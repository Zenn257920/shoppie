import { NextResponse } from "next/server";
import { getAdminOrders } from "@/lib/admin-cache";
import { requireAdmin } from "@/lib/require-admin";

/** GET /api/admin/orders — all orders, newest first (admin only). */
export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  return NextResponse.json(await getAdminOrders());
}
