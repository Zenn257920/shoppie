import { NextResponse } from "next/server";
import { getCachedProducts } from "@/lib/shop-cache";
import { getCurrentUser } from "@/lib/auth";

/** GET /api/products — all products with their variants. */
export async function GET() {
  if (!(await getCurrentUser())) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const products = await getCachedProducts();
  return NextResponse.json(products);
}
