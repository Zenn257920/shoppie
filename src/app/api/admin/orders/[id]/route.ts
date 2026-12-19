import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { changeOrderStatus, StockShortageError } from "@/lib/order-stock";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/constants";
import { requireAdminOrStaff } from "@/lib/require-admin";

/**
 * PATCH /api/admin/orders/[id] — change an order's status (admin or
 * staff; staff may do this and verify proofs, nothing else).
 * Stock follows the status (see src/lib/order-stock.ts): cancelling a
 * pending / confirmed / delivering order gives the ordered quantities
 * back to their variants; moving a cancelled order back re-takes them.
 * The product caches are revalidated too — the shop and admin product
 * lists show stock, so a restore must reach them at once.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await requireAdminOrStaff();
  if (!admin) {
    return NextResponse.json({ error: "Admin or staff only" }, { status: 403 });
  }
  const { id } = await params;
  let body: { status?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const status = body.status as OrderStatus | undefined;
  if (!status || !ORDER_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }
  let updated;
  try {
    updated = await changeOrderStatus(id, status);
  } catch (error) {
    if (error instanceof StockShortageError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }
  if (!updated) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }
  revalidateTag("admin-orders");
  revalidateTag("admin-dashboard");
  revalidateTag("admin-products");
  revalidateTag("shop-products");
  revalidateTag("my-orders");
  return NextResponse.json({ order: updated });
}
