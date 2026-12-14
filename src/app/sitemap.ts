import type { MetadataRoute } from "next";
import { SHOP_URL } from "@/lib/constants";
import { getCachedProducts } from "@/lib/shop-cache";

/**
 * Sitemap for Google: home + every product page.
 *
 * force-dynamic (same as the storefront pages) so the production
 * build never depends on the database being reachable — a static
 * sitemap would be generated at build time and fail the deploy if
 * Neon hiccuped. The product data underneath is still the 3-minute
 * shop-cache, so this does not hit the database per crawl. If the
 * lookup fails anyway, the sitemap degrades to just the home page
 * instead of erroring.
 */
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const home: MetadataRoute.Sitemap[number] = {
    url: SHOP_URL,
    changeFrequency: "daily",
    priority: 1,
  };
  try {
    const products = await getCachedProducts();
    return [
      home,
      ...products.map((product) => ({
        url: `${SHOP_URL}/products/${product.id}`,
        lastModified: product.createdAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
    ];
  } catch {
    return [home];
  }
}
