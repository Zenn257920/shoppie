import { NextRequest, NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, products, variants } from "@/db/schema";
import {
  DELIVERY_FEE_KYATS,
} from "@/lib/constants";
import { variantPrice } from "@/lib/utils";
import { checkoutSchema } from "@/lib/checkout-schema";
import { getCurrentUser } from "@/lib/auth";

interface CheckoutItem {
  variantId: string;
  quantity: number;
}

/**
 * POST /api/checkout — create an order from the cart.
 * Signed-in accounts only (401 for guests). Validates stock, snapshots
 * prices, decrements stock, attaches the order to the account.
 *
 * NOTE: the Neon HTTP driver has no interactive transactions, so the
 * stock check + order insert + stock decrement run as sequential
 * statements. A simultaneous checkout of the last unit can oversell by
 * one — the same check-then-insert race Smart Ride documents on its
 * 4-member join cap. Acceptable for v1; a reservation step comes later
 * if overselling ever happens in practice.
 */
export async function POST(req: NextRequest) {
  let body: {
    customerName?: string;
    customerPhone?: string;
    deliveryAddress?: string;
    paymentMethod?: string;
    paymentProofUrl?: string;
    items?: CheckoutItem[];
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // Buying needs an account — guests get 401 (the page sends them to
  // /login first, but the API is the enforcement).
  const sessionUser = await getCurrentUser().catch(() => null);
  if (!sessionUser) {
    return NextResponse.json(
      { error: "Please log in to place an order" },
      { status: 401 },
    );
  }

  // The customer details are validated by the shared Zod schema
  // (src/lib/checkout-schema.ts) — the same schema the checkout form
  // uses, so the two can never drift apart. Missing fields are passed
  // as "" so the schema's own messages ("Name is required", …) come
  // back instead of Zod's "expected string, received undefined".
  // The cart items keep their manual checks below (stock lives there).
  const parsed = checkoutSchema.safeParse({
    name: body.customerName ?? "",
    phone: body.customerPhone ?? "",
    deliveryAddress: body.deliveryAddress ?? "",
    paymentMethod: body.paymentMethod ?? "",
    proofUrl: body.paymentProofUrl ?? null,
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid checkout details" },
      { status: 400 },
    );
  }
  const customerName = parsed.data.name;
  const customerPhone = parsed.data.phone;
  const deliveryAddress = parsed.data.deliveryAddress;
  const paymentMethod = parsed.data.paymentMethod;
  const paymentProofUrl = parsed.data.proofUrl ?? null;
  const items = body.items ?? [];

  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json(
      { error: "Cart is empty" },
      { status: 400 },
    );
  }
  for (const item of items) {
    if (
      typeof item.variantId !== "string" ||
      !Number.isInteger(item.quantity) ||
      item.quantity <= 0
    ) {
      return NextResponse.json(
        { error: "Invalid cart item" },
        { status: 400 },
      );
    }
  }

  const variantIds = items.map((i) => i.variantId);
  const [foundVariants, foundProducts] = await Promise.all([
    db.select().from(variants).where(inArray(variants.id, variantIds)),
    db.select().from(products),
  ]);
  const productById = new Map(foundProducts.map((p) => [p.id, p]));

  let total = DELIVERY_FEE_KYATS;
  const lines: {
    variantId: string;
    productName: string;
    size: string;
    color: string;
    quantity: number;
    priceEach: number;
  }[] = [];
  for (const item of items) {
    const variant = foundVariants.find((v) => v.id === item.variantId);
    if (!variant) {
      return NextResponse.json(
        { error: "A product variant no longer exists" },
        { status: 400 },
      );
    }
    if (variant.stock < item.quantity) {
      const product = productById.get(variant.productId);
      return NextResponse.json(
        {
          error: `Not enough stock: ${product?.name ?? "item"} (${variant.size}, ${variant.color}) — only ${variant.stock} left`,
        },
        { status: 400 },
      );
    }
    const product = productById.get(variant.productId);
    if (!product) {
      return NextResponse.json(
        { error: "A product no longer exists" },
        { status: 400 },
      );
    }
    const price = variantPrice(product, variant);
    total += price * item.quantity;
    lines.push({
      variantId: variant.id,
      productName: product.name,
      size: variant.size,
      color: variant.color,
      quantity: item.quantity,
      priceEach: price,
    });
  }

  const [order] = await db
    .insert(orders)
    .values({
      userId: sessionUser.id,
      customerName,
      customerPhone,
      deliveryAddress,
      status: "pending",
      paymentMethod,
      paymentProofUrl,
      totalAmount: total,
    })
    .returning();

  await db.insert(orderItems).values(
    lines.map((l) => ({
      orderId: order.id,
      variantId: l.variantId,
      productName: l.productName,
      size: l.size,
      color: l.color,
      quantity: l.quantity,
      priceEach: l.priceEach,
    })),
  );

  for (const line of lines) {
    const variant = foundVariants.find((v) => v.id === line.variantId)!;
    await db
      .update(variants)
      .set({ stock: variant.stock - line.quantity })
      .where(eq(variants.id, variant.id));
  }

  return NextResponse.json({ order }, { status: 201 });
}
