import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { trackSchema } from "@/lib/checkout-schema";
import type { OrderWithItems } from "@/lib/types";

/** GET /api/orders/track?phone=09... — guest order tracking, no login. */
export async function GET(req: NextRequest) {
  // The phone is validated by the shared Zod schema
  // (src/lib/checkout-schema.ts) — the same schema the tracking form
  // uses. A missing phone is passed as "" so the schema's own message
  // comes back instead of Zod's "expected string, received undefined".
  const parsed = trackSchema.safeParse({
    phone: req.nextUrl.searchParams.get("phone") ?? "",
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid phone number" },
      { status: 400 },
    );
  }
  const phone = parsed.data.phone;
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.customerPhone, phone))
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
