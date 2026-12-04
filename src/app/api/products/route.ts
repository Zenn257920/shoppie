import { NextResponse } from "next/server";
import { getCachedProducts } from "@/lib/shop-cache";

/** GET /api/products — all products with their variants.
 * Public: the storefront needs no account. The payload is public
 * product data only (name, price, stock, images) — no internal or
 * cost fields exist on these rows. */
export async function GET() {
  const products = await getCachedProducts();
  return NextResponse.json(products);
}
