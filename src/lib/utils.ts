import type { products, variants } from "@/db/schema";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** "12500" -> "12,500 Ks" */
export function formatKs(amount: number): string {
  return `${amount.toLocaleString("en-US")} Ks`;
}

/**
 * Validate a post-login redirect target: a same-origin path only.
 * Returns undefined for anything absent, absolute, protocol-relative
 * (//evil.com), or pointing back at the account forms (that would
 * loop). Callers fall back to "/".
 */
export function getSafeNext(
  value: string | string[] | undefined,
): string | undefined {
  if (typeof value !== "string") return undefined;
  if (!value.startsWith("/") || value.startsWith("//")) return undefined;
  if (
    value === "/login" ||
    value === "/register" ||
    value.startsWith("/login?") ||
    value.startsWith("/register?")
  ) {
    return undefined;
  }
  return value;
}

/** A variant's selling price: its override, or the product's base price. */
export function variantPrice(
  product: typeof products.$inferSelect,
  variant: typeof variants.$inferSelect,
): number {
  return variant.priceOverride ?? product.basePrice;
}

export type ProductRow = typeof products.$inferSelect;
export type VariantRow = typeof variants.$inferSelect;

/** One extra gallery photo of a product (product_images row, trimmed). */
export interface GalleryImage {
  id: string;
  url: string;
  sortOrder: number;
}

export type ProductWithVariants = ProductRow & {
  variants: VariantRow[];
  /** Extra gallery photos, ordered by sortOrder (empty = none). */
  galleryImages: GalleryImage[];
  /** Lowest / highest price across variants (same when no overrides). */
  minPrice: number;
  maxPrice: number;
  /** Total stock across all variants. */
  totalStock: number;
};

export function withVariantStats(
  product: ProductRow,
  variants: VariantRow[],
  galleryImages: GalleryImage[] = [],
): ProductWithVariants {
  const prices = variants.map((v) => variantPrice(product, v));
  return {
    ...product,
    variants,
    galleryImages,
    minPrice: prices.length ? Math.min(...prices) : product.basePrice,
    maxPrice: prices.length ? Math.max(...prices) : product.basePrice,
    totalStock: variants.reduce((sum, v) => sum + v.stock, 0),
  };
}
