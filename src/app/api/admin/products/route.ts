import { randomUUID } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { productImages, products, variants } from "@/db/schema";
import { getAdminProducts } from "@/lib/admin-cache";
import { productFormSchema } from "@/lib/product-schema";
import { requireAdmin } from "@/lib/require-admin";
import { withVariantStats } from "@/lib/utils";

/** GET /api/admin/products — products + variants with stock (admin only). */
export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  const products = await getAdminProducts();
  return NextResponse.json(products);
}

/**
 * POST /api/admin/products — create a product with its variants and
 * gallery photos (admin only). The body is validated with the shared
 * productFormSchema (same schema the admin form uses). Product, variants
 * and gallery rows are inserted in one atomic Neon HTTP batch.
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
  const { name, description, basePrice, category, imageUrl, isSample } =
    parsed.data;
  const cleanVariants = parsed.data.variants;
  const cleanGalleryImages = parsed.data.galleryImages;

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
    isSample: isSample ?? false,
    createdAt: now,
  };
  const variantRows = cleanVariants.map((v) => ({
    id: randomUUID(),
    productId,
    size: v.size,
    color: v.color,
    stock: v.stock,
    priceOverride: v.priceOverride ?? null,
    // Per-variant photo from the admin form (null falls back to the
    // product photo, DESIGN.md §17).
    imageUrl: v.imageUrl ?? null,
    createdAt: now,
  }));
  // Gallery photos keep the admin's chosen order: sortOrder = index.
  const galleryRows = cleanGalleryImages.map((image, index) => ({
    id: randomUUID(),
    productId,
    url: image.url,
    sortOrder: index,
    createdAt: now,
  }));
  // Same collect-then-batch pattern as the PATCH route.
  const inserts = [];
  inserts.push(db.insert(products).values(productRow));
  inserts.push(db.insert(variants).values(variantRows));
  if (galleryRows.length > 0) {
    inserts.push(db.insert(productImages).values(galleryRows));
  }
  await db.batch([inserts[0], ...inserts.slice(1)]);
  revalidateTag("admin-products");
  revalidateTag("admin-dashboard");
  revalidateTag("shop-products");

  return NextResponse.json(
    withVariantStats(
      productRow,
      variantRows,
      galleryRows.map(({ id, url, sortOrder }) => ({ id, url, sortOrder })),
    ),
    { status: 201 },
  );
}
