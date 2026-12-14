import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { productImages, products, variants } from "@/db/schema";
import {
  withVariantStats,
  type GalleryImage,
  type ProductWithVariants,
} from "./utils";

/** Gallery rows trimmed to the shape the storefront/admin consume. */
function toGalleryImage(
  row: typeof productImages.$inferSelect,
): GalleryImage {
  return { id: row.id, url: row.url, sortOrder: row.sortOrder };
}

/** All products with their variants + gallery photos, newest first. */
export async function getProductsWithVariants(): Promise<
  ProductWithVariants[]
> {
  const [allProducts, allVariants, allGalleryImages] = await Promise.all([
    db.select().from(products).orderBy(products.createdAt),
    db.select().from(variants),
    db
      .select()
      .from(productImages)
      .orderBy(asc(productImages.sortOrder), asc(productImages.createdAt)),
  ]);
  const galleryByProduct = new Map<string, GalleryImage[]>();
  for (const row of allGalleryImages) {
    const list = galleryByProduct.get(row.productId) ?? [];
    list.push(toGalleryImage(row));
    galleryByProduct.set(row.productId, list);
  }
  // Newest first (createdAt desc) — the select above is asc, so reverse.
  return [...allProducts]
    .reverse()
    .map((p) =>
      withVariantStats(
        p,
        allVariants.filter((v) => v.productId === p.id),
        galleryByProduct.get(p.id) ?? [],
      ),
    );
}

/** One product with its variants + gallery photos, or null. */
export async function getProductById(
  id: string,
): Promise<ProductWithVariants | null> {
  const [rows, productVariants, galleryRows] = await Promise.all([
    db.select().from(products).where(eq(products.id, id)).limit(1),
    db.select().from(variants).where(eq(variants.productId, id)),
    db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, id))
      .orderBy(asc(productImages.sortOrder), asc(productImages.createdAt)),
  ]);
  if (!rows[0]) return null;
  return withVariantStats(
    rows[0],
    productVariants,
    galleryRows.map(toGalleryImage),
  );
}
