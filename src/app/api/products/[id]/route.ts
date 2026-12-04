import { NextResponse } from "next/server";
import { getCachedProduct } from "@/lib/shop-cache";
import { getCurrentUser } from "@/lib/auth";

/** GET /api/products/[id] — one product with its variants. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const { id } = await params;
  const product = await getCachedProduct(id);
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
  return NextResponse.json(product);
}
