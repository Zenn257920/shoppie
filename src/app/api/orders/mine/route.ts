import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getCachedMyOrders } from "@/lib/shop-cache";

/** GET /api/orders/mine — the signed-in customer's own orders, newest
 * first. Guests get 401: order history is account-only (the old guest
 * track-by-phone endpoint is gone). */
export async function GET() {
  const user = await getCurrentUser().catch(() => null);
  if (!user) {
    return NextResponse.json(
      { error: "Please log in to view your orders" },
      { status: 401 },
    );
  }
  return NextResponse.json(await getCachedMyOrders(user.id));
}
