import { NextResponse } from "next/server";
import { getProductsWithVariants } from "@/lib/products";
import { requireAdmin } from "@/lib/require-admin";

/** GET /api/admin/products — products + variants with stock (admin only). */
export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  const products = await getProductsWithVariants();
  return NextResponse.json(products);
}
