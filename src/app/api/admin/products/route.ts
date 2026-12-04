import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { products, variants } from "@/db/schema";
import { getProductsWithVariants } from "@/lib/products";
import { productFormSchema } from "@/lib/product-schema";
import { requireAdmin } from "@/lib/require-admin";
import { withVariantStats } from "@/lib/utils";

/** GET /api/admin/products — products + variants with stock (admin only). */
export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  const products = await getProductsWithVariants();
  return NextResponse.json(products);
}

/**
 * POST /api/admin/products — create a product with its variants (admin only).
 * The body is validated with the shared productFormSchema (same schema the
 * admin form uses). NOTE: the Neon HTTP driver has no interactive
 * transactions, so the product insert + variant inserts run as sequential
 * statements (same caveat as the checkout route). A failure halfway leaves
 * the product without some variants — acceptable for v1 admin use; the
 * admin can see the partial product in the list and re-add it.
 */
export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = productFormSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid product data" },
      { status: 400 },
    );
  }
  const { name, description, basePrice, category, imageUrl } = parsed.data;
  const cleanVariants = parsed.data.variants;

  const productId = randomUUID();
  // createdAt is set here only so the in-memory rows match the drizzle
  // select types for withVariantStats below — the DB defaultNow() is
  // what actually lands in the row.
  const now = new Date();
  const productRow = {
    id: productId,
    name,
    description,
    basePrice,
    imageUrl,
    category,
    isSample: false,
    createdAt: now,
  };
  await db.insert(products).values(productRow);

  const variantRows = cleanVariants.map((v) => ({
    id: randomUUID(),
    productId,
    size: v.size,
    color: v.color,
    stock: v.stock,
    priceOverride: v.priceOverride ?? null,
    createdAt: now,
  }));
  await db.insert(variants).values(variantRows);

  return NextResponse.json(withVariantStats(productRow, variantRows), {
    status: 201,
  });
}
