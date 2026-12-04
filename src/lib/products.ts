import { eq } from "drizzle-orm";
import { db } from "@/db";
import { products, variants } from "@/db/schema";
import { withVariantStats, type ProductWithVariants } from "./utils";

/** All products with their variants, newest first. */
export async function getProductsWithVariants(): Promise<
  ProductWithVariants[]
> {
  const [allProducts, allVariants] = await Promise.all([
    db.select().from(products).orderBy(products.createdAt),
    db.select().from(variants),
  ]);
  // Newest first (createdAt desc) — the select above is asc, so reverse.
  return [...allProducts]
    .reverse()
    .map((p) =>
      withVariantStats(
        p,
        allVariants.filter((v) => v.productId === p.id),
      ),
    );
}

/** One product with its variants, or null. */
export async function getProductById(
  id: string,
): Promise<ProductWithVariants | null> {
  const [rows, productVariants] = await Promise.all([
    db.select().from(products).where(eq(products.id, id)).limit(1),
    db.select().from(variants).where(eq(variants.productId, id)),
  ]);
  if (!rows[0]) return null;
  return withVariantStats(rows[0], productVariants);
}
