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

/** A variant's selling price: its override, or the product's base price. */
export function variantPrice(
  product: typeof products.$inferSelect,
  variant: typeof variants.$inferSelect,
): number {
  return variant.priceOverride ?? product.basePrice;
}

export type ProductRow = typeof products.$inferSelect;
export type VariantRow = typeof variants.$inferSelect;

export type ProductWithVariants = ProductRow & {
  variants: VariantRow[];
  /** Lowest / highest price across variants (same when no overrides). */
  minPrice: number;
  maxPrice: number;
  /** Total stock across all variants. */
  totalStock: number;
};

export function withVariantStats(
  product: ProductRow,
  variants: VariantRow[],
): ProductWithVariants {
  const prices = variants.map((v) => variantPrice(product, v));
  return {
    ...product,
    variants,
    minPrice: prices.length ? Math.min(...prices) : product.basePrice,
    maxPrice: prices.length ? Math.max(...prices) : product.basePrice,
    totalStock: variants.reduce((sum, v) => sum + v.stock, 0),
  };
}
