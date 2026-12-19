import { NextRequest, NextResponse, after } from "next/server";
import { revalidateTag } from "next/cache";
import { eq, inArray, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { orderItems, orders, products, proofs, variants } from "@/db/schema";
import { AVAILABLE_PAYMENT_METHODS } from "@/lib/constants";
import { getDeliveryZone } from "@/lib/delivery-zones";
import { variantPrice } from "@/lib/utils";
import { checkoutSchema } from "@/lib/checkout-schema";
import { getCurrentUser } from "@/lib/auth";
import {
  checkDuplicateProof,
  claimProofForOrder,
  DUPLICATE_PROOF_ERROR,
  releaseProofClaim,
} from "@/lib/proofs";
import { notifyOrderPlaced } from "@/lib/order-emails";
import { notifyOrderPlacedTelegram } from "@/lib/telegram";
import {
  PROMO_ERRORS,
  claimPromoUsage,
  findPromoByCode,
  normalizePromoCode,
  releasePromoUsage,
  validatePromo,
} from "@/lib/promo";

interface CheckoutItem {
  variantId: string;
  quantity: number;
}

/**
 * POST /api/checkout — create an order from the cart.
 * Signed-in accounts only (401 for guests). Validates stock, snapshots
 * prices, decrements stock, attaches the order to the account. The
 * delivery zone + fee are validated here against the server-side zone
 * config (src/lib/delivery-zones.ts) — the client never sends a total.
 *
 * Neon HTTP batch runs the writes atomically. The database stock constraint
 * rejects a simultaneous checkout that would make stock negative.
 *
 * KBZPay / WavePay attach a payment proof by proofId (never a URL):
 * the proof must belong to the session user and be unclaimed, and the
 * claim (proofs.order_id, UNIQUE) runs before the batch so two
 * concurrent checkouts cannot reuse one proof — see src/lib/proofs.ts.
 * Uploading a proof alone never marks anything Paid; the order is
 * created pending and only an admin confirms it.
 *
 * Promo codes (batch 2): the client sends only the typed code. It is
 * validated here against the server-computed items subtotal BEFORE
 * the proof claim (an invalid code must not burn a proof), the usage
 * slot is claimed after the proof claim and before the batch, and
 * both claims are released if the batch fails. The discount comes
 * off the items subtotal only — the delivery fee is unchanged — and
 * never exceeds the subtotal (src/lib/promo.ts). Promo failures carry
 * `promoError: true` so the checkout page can clear its applied-code
 * state. No code sent = behaviour exactly as before.
 */
export async function POST(req: NextRequest) {
  let body: {
    customerName?: string;
    customerPhone?: string;
    deliveryAddress?: string;
    deliveryZone?: string;
    paymentMethod?: string;
    paymentProofId?: string;
    promoCode?: string;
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
    deliveryZone: body.deliveryZone ?? "",
    paymentMethod: body.paymentMethod ?? "",
    proofId: body.paymentProofId ?? null,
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
  // The zone is validated by the shared schema (deliverable zones
  // only) — a forged or unlisted zone never reaches the total. The
  // fee comes from the server-side zone config, never the frontend.
  const zone = getDeliveryZone(parsed.data.deliveryZone);
  if (!zone) {
    return NextResponse.json(
      { error: "ဤဒေသသို့ လောလောဆယ် မပို့ဆောင်နိုင်သေးပါ" },
      { status: 400 },
    );
  }
  const paymentMethod = parsed.data.paymentMethod;
  if (!AVAILABLE_PAYMENT_METHODS.includes(paymentMethod)) {
    return NextResponse.json({ error: "This payment method is not available yet" }, { status: 400 });
  }
  const proofId = parsed.data.proofId ?? null;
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

  const quantities = new Map<string, number>();
  for (const item of items) {
    const quantity = (quantities.get(item.variantId) ?? 0) + item.quantity;
    if (!Number.isSafeInteger(quantity)) {
      return NextResponse.json({ error: "Invalid cart quantity" }, { status: 400 });
    }
    quantities.set(item.variantId, quantity);
  }
  const combinedItems = [...quantities].map(([variantId, quantity]) => ({ variantId, quantity }));
  const variantIds = combinedItems.map((i) => i.variantId);
  const [foundVariants, foundProducts] = await Promise.all([
    db.select().from(variants).where(inArray(variants.id, variantIds)),
    db.select().from(products),
  ]);
  const productById = new Map(foundProducts.map((p) => [p.id, p]));

  // The total is computed here from DB prices + the server-side zone
  // fee — the client never sends a total, so a forged total cannot
  // change what is charged. The fee is per order, added once. The
  // items subtotal is tracked separately: a promo discount comes off
  // the subtotal only, never the fee.
  let itemsSubtotal = 0;
  const lines: {
    variantId: string;
    productName: string;
    size: string;
    color: string;
    quantity: number;
    priceEach: number;
  }[] = [];
  for (const item of combinedItems) {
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
    itemsSubtotal += price * item.quantity;
    lines.push({
      variantId: variant.id,
      productName: product.name,
      size: variant.size,
      color: variant.color,
      quantity: item.quantity,
      priceEach: price,
    });
  }

  // Promo code: validated against the server subtotal BEFORE the
  // proof claim below, so an invalid code never burns a payment
  // proof and the order is simply not placed. The usage slot itself
  // is claimed later (after the proof claim) — validation here only
  // decides whether the code may be used and for how much.
  const promoCode =
    typeof body.promoCode === "string" ? normalizePromoCode(body.promoCode) : "";
  let promoRow: Awaited<ReturnType<typeof findPromoByCode>> = null;
  let discountAmount = 0;
  if (promoCode) {
    promoRow = await findPromoByCode(promoCode);
    const result = validatePromo(promoRow, itemsSubtotal);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, promoError: true },
        { status: 400 },
      );
    }
    discountAmount = result.discountAmount;
  }
  const total = itemsSubtotal - discountAmount + zone.feeKyats;

  const orderId = randomUUID();
  // Set in the proof check below when this account's screenshot was
  // already used on its own earlier order (admin/staff warning).
  let proofDuplicateWarning = false;

  // KBZPay / WavePay: the proof must exist, belong to this account,
  // and not be attached to another order already. This check runs
  // AFTER the stock/total validation above, so a checkout that fails
  // validation never burns the proof.
  if (proofId) {
    const [proof] = await db
      .select()
      .from(proofs)
      .where(eq(proofs.id, proofId))
      .limit(1);
    if (!proof || proof.userId !== sessionUser.id) {
      return NextResponse.json(
        { error: "Payment proof is invalid. Please re-upload the screenshot." },
        { status: 400 },
      );
    }
    if (proof.orderId) {
      return NextResponse.json(
        { error: "This payment proof was already used for another order." },
        { status: 409 },
      );
    }
    // Duplicate-slip re-check (2026-12-19): upload already rejects a
    // screenshot used on another account's order, but two accounts
    // could upload the same file before either checks out — so the
    // hash is checked again here, against proofs attached to orders.
    // Another account's slip → reject; this account's own earlier
    // slip → place the order flagged for admin/staff to verify.
    const duplicate = await checkDuplicateProof({
      fileHash: proof.fileHash,
      userId: sessionUser.id,
      excludeProofId: proof.id,
    });
    if (duplicate.otherUser) {
      return NextResponse.json(
        { error: DUPLICATE_PROOF_ERROR, duplicateProof: true },
        { status: 409 },
      );
    }
    proofDuplicateWarning = duplicate.sameUser;
  }

  // Claim the proof BEFORE the order batch: the claim only matches
  // while order_id is still NULL, so two concurrent checkouts with
  // the same proofId race on this one UPDATE and only one wins (the
  // loser gets 409 below). The order insert then carries the proof in
  // the same atomic batch as the stock decrement.
  let claimedProof = false;
  if (proofId) {
    claimedProof = await claimProofForOrder({
      proofId,
      userId: sessionUser.id,
      orderId,
    });
    if (!claimedProof) {
      return NextResponse.json(
        { error: "This payment proof was already used for another order." },
        { status: 409 },
      );
    }
  }

  // Claim the promo usage slot after the proof claim and before the
  // batch: the conditional UPDATE only matches while the code is
  // active and under its usage limit, so a race for the last slot
  // has exactly one winner. The loser releases its proof claim and
  // gets the usage-limit error — no order is placed at full price
  // behind the customer's back.
  let claimedPromo = false;
  if (promoRow) {
    try {
      claimedPromo = await claimPromoUsage(promoRow.id);
    } catch (error) {
      if (claimedProof && proofId) {
        await releaseProofClaim({ proofId, orderId }).catch(() => null);
      }
      console.error("Checkout promo claim failed", error);
      return NextResponse.json(
        { error: "Could not place order. Please refresh your cart and try again." },
        { status: 409 },
      );
    }
    if (!claimedPromo) {
      if (claimedProof && proofId) {
        await releaseProofClaim({ proofId, orderId }).catch(() => null);
      }
      return NextResponse.json(
        { error: PROMO_ERRORS.usageLimit, promoError: true },
        { status: 400 },
      );
    }
  }

  try {
    const [created] = await db.batch([
      db.insert(orders).values({
        id: orderId,
        userId: sessionUser.id,
        customerName,
        customerPhone,
        deliveryAddress,
        deliveryZone: zone.id,
        status: "pending",
        paymentMethod,
        paymentProofId: proofId,
        proofDuplicateWarning,
        // Snapshot of the applied code + the Ks taken off the items
        // subtotal (null / 0 when no code was used).
        promoCode: promoRow ? promoCode : null,
        discountAmount,
        totalAmount: total,
      }).returning(),
      ...lines.map((line) =>
        db.update(variants)
          .set({ stock: sql`${variants.stock} - ${line.quantity}` })
          .where(sql`${variants.id} = ${line.variantId}`),
      ),
      db.insert(orderItems).values(lines.map((line) => ({
        orderId,
        variantId: line.variantId,
        productName: line.productName,
        size: line.size,
        color: line.color,
        quantity: line.quantity,
        priceEach: line.priceEach,
      }))),
    ]);
    revalidateTag("admin-orders");
    revalidateTag("admin-dashboard");
    revalidateTag("admin-products");
    revalidateTag("shop-products");
    revalidateTag("my-orders");
    // Order emails (admin notification + customer confirmation) run
    // after the response is sent: Gmail SMTP latency never delays
    // checkout, and notifyOrderPlaced swallows its own failures, so
    // a mail problem can never fail an order that already succeeded.
    after(async () => {
      // Telegram alert (2026-12-19): no-op unless
      // TELEGRAM_BOT_TOKEN + TELEGRAM_ADMIN_CHAT_ID are set, and it
      // swallows its own failures — same guarantee as the emails.
      await notifyOrderPlacedTelegram({
        orderId,
        customerName,
        customerPhone,
        customerEmail: sessionUser.email,
        deliveryAddress,
        deliveryZoneName: `${zone.name} (${zone.nameEn})`,
        deliveryEta: zone.eta,
        deliveryFeeKyats: zone.feeKyats,
        paymentMethod,
        promoCode: promoRow ? promoCode : null,
        discountAmount,
        totalAmount: total,
        lines,
      });
      await notifyOrderPlaced({
        orderId,
        customerName,
        customerPhone,
        customerEmail: sessionUser.email,
        deliveryAddress,
        deliveryZoneName: `${zone.name} (${zone.nameEn})`,
        deliveryEta: zone.eta,
        deliveryFeeKyats: zone.feeKyats,
        paymentMethod,
        promoCode: promoRow ? promoCode : null,
        discountAmount,
        totalAmount: total,
        lines,
      });
    });
    return NextResponse.json({ order: created[0] }, { status: 201 });
  } catch (error) {
    // The order failed after the proof was claimed — release the
    // claim so the same proof can be used on a retry. The release
    // only matches this order id, so a successful order can never
    // lose its proof to a late failure path. The promo usage slot
    // goes back too, so a failed order never eats the limit.
    if (claimedProof && proofId) {
      await releaseProofClaim({ proofId, orderId }).catch(() => null);
    }
    if (claimedPromo && promoRow) {
      await releasePromoUsage(promoRow.id).catch(() => null);
    }
    console.error("Checkout failed", error);
    return NextResponse.json({ error: "Could not place order. Please refresh your cart and try again." }, { status: 409 });
  }
}
