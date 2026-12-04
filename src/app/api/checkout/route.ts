import { NextRequest, NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, products, variants } from "@/db/schema";
import {
  DELIVERY_FEE_KYATS,
  PAYMENT_METHODS,
  PAYMENT_PROOF_REQUIRED,
  type PaymentMethod,
} from "@/lib/constants";
import { variantPrice } from "@/lib/utils";
import { getCurrentUser } from "@/lib/auth";

interface CheckoutItem {
  variantId: string;
  quantity: number;
}

/**
 * POST /api/checkout — create an order from the cart.
 * Works as guest (no login needed); attaches the signed-in user when
 * there is one. Validates stock, snapshots prices, decrements stock.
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

  const customerName = body.customerName?.trim();
  const customerPhone = body.customerPhone?.trim();
  const deliveryAddress = body.deliveryAddress?.trim();
  const paymentMethod = body.paymentMethod as PaymentMethod | undefined;
  const items = body.items ?? [];

  if (!customerName || !customerPhone || !deliveryAddress) {
    return NextResponse.json(
      { error: "Name, phone and delivery address are required" },
      { status: 400 },
    );
  }
  if (!paymentMethod || !PAYMENT_METHODS.includes(paymentMethod)) {
    return NextResponse.json(
      { error: "Invalid payment method" },
      { status: 400 },
    );
  }
  if (
    PAYMENT_PROOF_REQUIRED.includes(paymentMethod) &&
    !body.paymentProofUrl
  ) {
    return NextResponse.json(
      { error: "Payment proof is required for KBZPay / WavePay" },
      { status: 400 },
    );
  }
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

  // Attach the account when signed in; guests check out with userId null.
  const sessionUser = await getCurrentUser().catch(() => null);

  const [order] = await db
    .insert(orders)
    .values({
      userId: sessionUser?.id ?? null,
      customerName,
      customerPhone,
      deliveryAddress,
      status: "pending",
      paymentMethod,
      paymentProofUrl: body.paymentProofUrl ?? null,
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
