import { NextResponse } from "next/server";
import { getAdminOrders } from "@/lib/admin-cache";
import { requireAdminOrStaff } from "@/lib/require-admin";

/** GET /api/admin/orders — all orders, newest first. Admin or staff
 * (staff verify proofs + update delivery status, 2026-12-19). */
export async function GET() {
  const admin = await requireAdminOrStaff();
  if (!admin) {
    return NextResponse.json({ error: "Admin or staff only" }, { status: 403 });
  }
  return NextResponse.json(await getAdminOrders());
}
