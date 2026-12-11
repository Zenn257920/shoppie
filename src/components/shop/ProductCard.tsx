"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { formatKs, type ProductWithVariants } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { QuickAddModal } from "./QuickAddModal";
import { cn } from "@/lib/utils";

export const pastels = ["bg-lemon", "bg-blueberry", "bg-pistachio", "bg-strawberry", "bg-apricot"];
export function productPastel(category: string, index: number) {
  const key = category.toLowerCase();
  if (key.includes("t-shirt") || key.includes("tee")) return pastels[0];
  if (key.includes("shirt")) return pastels[1];
  if (key.includes("pant")) return pastels[2];
  if (key.includes("dress")) return pastels[3];
  if (key.includes("kid")) return pastels[4];
  return pastels[index % pastels.length];
}

/** Swatch colour for a colour name (presentation only — the real
 * colour list still comes from the product's variants). Unknown names
 * fall back to a neutral grey dot. */
const COLOR_HEX: Record<string, string> = {
  black: "#17140f",
  white: "#ffffff",
  gray: "#9c978e",
  grey: "#9c978e",
  red: "#b3261e",
  blue: "#3b5bdb",
  navy: "#1f2a44",
  green: "#2f7d32",
  pink: "#f6c9cf",
  yellow: "#e4d06f",
  brown: "#8b5e3c",
  beige: "#e9e2d2",
  orange: "#f35c29",
  purple: "#7c5cbf",
  cream: "#f4f3f0",
  khaki: "#b5a67c",
};
function colorHex(name: string) {
  return COLOR_HEX[name.trim().toLowerCase()] ?? "#9c978e";
}

/**
 * One product tile on the shop home page (Kestrel × Lunera —
 * DESIGN.md §22): square image with 4px corners, the နမူနာ badge as
 * a white pill on the image, category in small caps, then name left
 * (Nunito 800) and price right (Baloo 2 700) on one row, colour dots
 * + sizes/colours below, and QUICK ADD + SAVE buttons under the card.
 *
 * The card itself is NOT a link any more — the buttons sit outside
 * the link, so the tile is a div with the image + info linked and the
 * actions below it. QUICK ADD opens the size/colour modal (same
 * VariantPicker as the product page); SAVE keeps the product in the
 * browser's localStorage and the grid's "Saved" filter.
 */
export function ProductCard({
  product,
  index = 0,
  isSaved = false,
  onToggleSave,
}: {
  product: ProductWithVariants;
  index?: number;
  isSaved?: boolean;
  onToggleSave?: () => void;
}) {
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const price =
    product.minPrice === product.maxPrice
      ? formatKs(product.minPrice)
      : `${formatKs(product.minPrice)} – ${formatKs(product.maxPrice)}`;
  const soldOut = product.totalStock <= 0;
  const sizes = [...new Set(product.variants.map((v) => v.size))].join(", ");
  const colors = [...new Set(product.variants.map((v) => v.color))];

  return (
    <div>
      <Link href={`/products/${product.id}`} className="block">
        <div
          className={`relative flex aspect-square items-center justify-center overflow-hidden rounded ${productPastel(product.category, index)}`}
        >
          {product.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.imageUrl}
              alt={product.name}
              className="h-full w-full object-contain p-[10%]"
            />
          ) : (
            <span className="font-display text-6xl font-extrabold text-ink/40">{product.name.charAt(0)}</span>
          )}
          {product.isSample && (
            <span className="absolute left-2 top-2 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-ink">
              နမူနာ
            </span>
          )}
        </div>
        <div className="pt-2">
          <p className="text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-muted-foreground">
            {product.category}
          </p>
          {/* Name left, price right — one row, name truncates. (The
              stacked layout from §5 is superseded by §22: the demo
              was judged on a phone and the row reads fine at this
              size because the name truncates and the price is
              shrink-0.) */}
          <div className="mt-0.5 flex items-baseline gap-2">
            <h3
              title={product.name}
              className="min-w-0 flex-1 truncate font-sans text-[16.5px] font-extrabold leading-tight text-ink"
            >
              {product.name}
            </h3>
            <p
              className="shrink-0 font-display text-[16.5px] font-bold leading-tight text-ink"
              aria-label={soldOut ? "Sold out" : price}
              title={soldOut ? "Sold out" : price}
            >
              {soldOut
                ? "Sold out"
                : product.minPrice === product.maxPrice
                  ? price
                  : (
                    <>
                      <span className="sm:hidden">From {formatKs(product.minPrice)}</span>
                      <span className="hidden sm:inline">{price}</span>
                    </>
                  )}
            </p>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <span className="flex shrink-0 gap-1" aria-label={`Colours: ${colors.join(", ")}`}>
              {colors.map((c) => (
                <span
                  key={c}
                  title={c}
                  className="size-[13px] rounded-full border border-ink/15"
                  style={{ backgroundColor: colorHex(c) }}
                />
              ))}
            </span>
            <p className="min-w-0 flex-1 truncate">
              {sizes} · {colors.join(", ")}
            </p>
          </div>
        </div>
      </Link>
      <div className="mt-2 flex gap-2">
        <Button
          type="button"
          size="sm"
          disabled={soldOut}
          onClick={() => setQuickAddOpen(true)}
          className="h-11 min-h-[46px] flex-1 rounded text-xs font-extrabold uppercase tracking-[0.18em] hover:bg-brand"
        >
          {soldOut ? "Sold out" : "Quick Add"}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          aria-pressed={isSaved}
          onClick={onToggleSave}
          className={cn(
            "h-11 min-h-[46px] rounded border-[1.5px] text-xs font-extrabold uppercase tracking-[0.18em]",
            isSaved
              ? "border-brand bg-brand-soft text-brand"
              : "border-ink",
          )}
        >
          <Heart className={cn("size-4", isSaved && "fill-brand text-brand")} />
          Save
        </Button>
      </div>
      {quickAddOpen && (
        <QuickAddModal product={product} onClose={() => setQuickAddOpen(false)} />
      )}
    </div>
  );
}
