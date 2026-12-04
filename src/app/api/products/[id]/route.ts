import { NextResponse } from "next/server";
import { getCachedProduct } from "@/lib/shop-cache";

/** GET /api/products/[id] — one product with its variants.
 * Public, same as the list route (see above). */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const product = await getCachedProduct(id);
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
  return NextResponse.json(product);
}
