import type { MetadataRoute } from "next";
import { SHOP_URL } from "@/lib/constants";

/**
 * Crawlers may index the storefront (home + product pages).
 * Account and admin areas stay out of search results — they need a
 * login anyway, this just keeps them out of the index.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/cart", "/checkout", "/orders", "/api"],
    },
    sitemap: `${SHOP_URL}/sitemap.xml`,
  };
}
