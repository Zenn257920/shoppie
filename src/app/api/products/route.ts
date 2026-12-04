import { NextResponse } from "next/server";
import { getProductsWithVariants } from "@/lib/products";

/** GET /api/products — all products with their variants. */
export async function GET() {
  const products = await getProductsWithVariants();
  return NextResponse.json(products);
}
