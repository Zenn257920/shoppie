import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { cancelPendingOrder } from "@/lib/order-stock";

/**
 * POST /api/orders/[id]/cancel — the customer cancels their own
 * order (batch 2, 2026-12-14). Policy: only while the order is
 * still "pending"; once the shop confirms it, only the admin can
 * cancel. Prepaid (KBZPay/WavePay) pending orders may cancel too —
 * the refund is arranged manually with the shop (the UI says so;
 * no refund timing is promised anywhere).
 *
 * An order that does not exist and an order that belongs to someone
 * else both answer 404, so the endpoint never leaks whether an
 * order id is real. The actual cancel is one atomic statement
 * (cancelPendingOrder): its WHERE status = 'pending' claim is the
 * race guard against an admin confirming at the same moment, and
 * losing that race answers the same 409 as an already-confirmed
 * order. Stock restore + promo usage give-back ride along in that
 * statement, so the product/order caches are revalidated here.
 */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser().catch(() => null);
  if (!user) {
    return NextResponse.json(
      { error: "ကျေးဇူးပြု၍ အရင် login ဝင်ပါ။" },
      { status: 401 },
    );
  }
  const { id } = await params;
  // A malformed id is just "not found" — never a 500 from the uuid
  // cast, and indistinguishable from someone else's order.
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      id,
    );
  const [order] = isUuid
    ? await db
        .select({
          id: orders.id,
          userId: orders.userId,
          status: orders.status,
        })
        .from(orders)
        .where(eq(orders.id, id))
        .limit(1)
    : [];
  if (!order || order.userId !== user.id) {
    return NextResponse.json(
      { error: "အော်ဒါ မတွေ့ပါ။" },
      { status: 404 },
    );
  }
  const cannotCancel = NextResponse.json(
    {
      error:
        "ဒီအော်ဒါကို ဖျက်သိမ်း၍ မရတော့ပါ။ ဆိုင်မှ အတည်ပြုပြီးသား ဖြစ်နိုင်ပါသည်။",
    },
    { status: 409 },
  );
  if (order.status !== "pending") {
    return cannotCancel;
  }
  const cancelled = await cancelPendingOrder(order.id, user.id);
  if (!cancelled) {
    // Lost the race: the shop confirmed (or it was already
    // cancelled) between the lookup above and the claim.
    return cannotCancel;
  }
  revalidateTag("my-orders");
  revalidateTag("admin-orders");
  revalidateTag("admin-dashboard");
  revalidateTag("admin-products");
  revalidateTag("shop-products");
  return NextResponse.json({ ok: true, status: "cancelled" });
}
