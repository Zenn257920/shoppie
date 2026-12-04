import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { requireAdmin } from "@/lib/require-admin";
import type { OrderWithItems } from "@/lib/types";

/** GET /api/admin/orders — all orders, newest first (admin only). */
export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  const rows = await db
    .select()
    .from(orders)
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
