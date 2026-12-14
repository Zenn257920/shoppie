import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCachedProduct } from "@/lib/shop-cache";
import { ProductDetail } from "@/components/shop/ProductDetail";
import { SHOP_NAME } from "@/lib/constants";
import { formatKs } from "@/lib/utils";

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

  return <ProductDetail product={product} />;
}
