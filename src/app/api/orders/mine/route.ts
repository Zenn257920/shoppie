import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import type { OrderWithItems } from "@/lib/types";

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
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, user.id))
    .orderBy(desc(orders.createdAt));
  const result: OrderWithItems[] = [];
  for (const order of rows) {
    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));
    result.push({ ...order, items });
  }
  return NextResponse.json(result);
}
