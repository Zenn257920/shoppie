import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCachedProduct, getCachedProducts } from "@/lib/shop-cache";
import { ProductDetail, RelatedProducts } from "@/components/shop/ProductDetail";
import { ProductReviews } from "@/components/shop/ProductReviews";
import { SHOP_NAME, SHOP_URL } from "@/lib/constants";
import { formatKs, type ProductWithVariants } from "@/lib/utils";

export const dynamic = "force-dynamic";

/**
 * Per-product share preview: a product link pasted into Facebook /
 * Messenger shows the product name, price and photo instead of the
 * generic site card. A missing product 404s from here so the HTTP
 * status is a real 404; a database hiccup returns no metadata and
 * lets the page itself surface the error.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  let product;
  try {
    product = await getCachedProduct(id);
  } catch {
    // Database hiccup: return no metadata and let the page fetch
    // surface the real error (error.tsx) instead of a false 404.
    return {};
  }
  // notFound() here (not just in the page) so a dead product link
  // returns a real HTTP 404 — with loading.tsx streaming the shell
  // first, the page-level notFound() alone would answer 200.
  if (!product) notFound();

  const price =
    product.minPrice === product.maxPrice
      ? formatKs(product.minPrice)
      : `${formatKs(product.minPrice)} – ${formatKs(product.maxPrice)}`;
  const title = `${product.name} — ${price}`;
  const description =
    product.description.trim() ||
    `${product.name} — ${price} at ${SHOP_NAME}. Order online, pay by Cash on Delivery, KBZPay or WavePay.`;

  return {
    title,
    description,
    openGraph: {
      type: "website",
      siteName: SHOP_NAME,
      title: `${title} | ${SHOP_NAME}`,
      description,
      url: `/products/${product.id}`,
      ...(product.imageUrl
        ? { images: [{ url: product.imageUrl, alt: product.name }] }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SHOP_NAME}`,
      description,
      ...(product.imageUrl ? { images: [product.imageUrl] } : {}),
    },
  };
}

/** How many related products the detail page shows at most. */
const RELATED_LIMIT = 4;

/**
 * Related products for the detail page: same category first, then the
 * rest of the catalogue, the current product always excluded (the
 * newest-first order from getCachedProducts is kept inside each
 * group). A failure here only hides the section — the product itself
 * already loaded, so the page must still render.
 */
async function getRelatedProducts(
  product: ProductWithVariants,
): Promise<ProductWithVariants[]> {
  let all: ProductWithVariants[];
  try {
    all = await getCachedProducts();
  } catch {
    return [];
  }
  const others = all.filter((p) => p.id !== product.id);
  const sameCategory = others.filter((p) => p.category === product.category);
  const rest = others.filter((p) => p.category !== product.category);
  return [...sameCategory, ...rest].slice(0, RELATED_LIMIT);
}

/**
 * schema.org Product structured data for search engines, built from
 * the real product row only — no ratings or reviews (the shop has
 * none, and inventing them is exactly what this must not do). The
 * price is the lowest variant price in MMK; availability follows the
 * total variant stock.
 */
function productJsonLd(product: ProductWithVariants): string {
  const url = `${SHOP_URL}/products/${product.id}`;
  // Product photos are absolute Blob URLs in production; the local
  // dev fallback is a root-relative path, which structured data
  // cannot use as-is.
  const image = product.imageUrl
    ? product.imageUrl.startsWith("http")
      ? product.imageUrl
      : `${SHOP_URL}${product.imageUrl}`
    : null;
  const description = product.description.trim();
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    ...(description ? { description } : {}),
    ...(image ? { image: [image] } : {}),
    category: product.category,
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "MMK",
      price: product.minPrice,
      availability:
        product.totalStock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
  };
  // Escape "<" so a product name/description containing "</script>"
  // can never break out of the script tag.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

// Public: guests can view product detail without an account
// (buying still needs one — see VariantPicker).
export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getCachedProduct(id);
  if (!product) notFound();

  const related = await getRelatedProducts(product);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: productJsonLd(product) }}
      />
      <ProductDetail product={product} />
      <ProductReviews productId={product.id} />
      <RelatedProducts products={related} />
    </>
  );
}
