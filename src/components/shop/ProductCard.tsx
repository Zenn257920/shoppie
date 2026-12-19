"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { formatKs, type ProductWithVariants } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { QuickAddModal } from "./QuickAddModal";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";
import { normalizeCategory } from "@/lib/product-search";
import { AnimatePresence, motion } from "framer-motion";
import { SOFT_SPRING } from "./motion";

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
 * a white pill on the image, category in small caps, then name and
 * price (stacked on mobile so the full name reads, name left +
 * price right from sm up), colour dots + sizes/colours below, and
 * QUICK ADD + SAVE buttons under the card. On mobile SAVE is
 * heart-only and QUICK ADD letter-spacing tightens so both buttons
 * fit the ~150px card in the 2-column grid (2026-12-14 fix — the
 * wide tracking + SAVE label overflowed into the next card).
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
  const { t } = useLanguage();
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  // Bumped on every SAVE tap so the heart pops (DESIGN.md §27);
  // starts at 0 = no pop on first render.
  const [heartPop, setHeartPop] = useState(0);
  const price =
    product.minPrice === product.maxPrice
      ? formatKs(product.minPrice)
      : `${formatKs(product.minPrice)} – ${formatKs(product.maxPrice)}`;
  const soldOut = product.totalStock <= 0;
  const sizes = [...new Set(product.variants.map((v) => v.size))].join(", ");
  const colors = [...new Set(product.variants.map((v) => v.color))];

  return (
    <div className="group flex h-full flex-col">
      <Link href={`/products/${product.id}`} className="block">
        <div
          className={`relative flex aspect-square items-center justify-center overflow-hidden rounded transition-transform duration-150 active:scale-[0.99] ${productPastel(product.category, index)}`}
        >
          {product.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              loading="lazy"
              decoding="async"
              src={product.imageUrl}
              alt={product.name}
              className="h-full w-full object-cover p-[10%] transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <span className="font-display text-6xl font-extrabold text-ink/40">{product.name.charAt(0)}</span>
          )}
          {product.isSample && (
            <span className="absolute left-2 top-2 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-ink">
              {t("card.sample")}
            </span>
          )}
        </div>
        <div className="pt-2">
          <p className="text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-muted-foreground">
            {normalizeCategory(product.category)}
          </p>
          {/* Name + price: stacked on mobile (full name on its own
              line, price under it — the one-row layout truncated
              names to "Air-Lay…" in the 2-column grid, 2026-12-14),
              name left / price right from sm up. The name reserves
              two lines on mobile so prices align across the row;
              the button row is mt-auto so buttons align too. */}
          <div className="mt-0.5 flex flex-col sm:flex-row sm:items-baseline sm:gap-2">
            <h3
              title={product.name}
              className="line-clamp-2 min-h-[2.5em] min-w-0 flex-1 font-sans text-[15px] font-extrabold leading-snug text-ink sm:text-[16.5px]"
            >
              {product.name}
            </h3>
            <p
              className="shrink-0 whitespace-nowrap font-display text-[16.5px] font-bold leading-tight text-ink"
              aria-label={soldOut ? t("card.soldOut") : price}
              title={soldOut ? t("card.soldOut") : price}
            >
              {soldOut
                ? t("card.soldOut")
                : product.minPrice === product.maxPrice
                  ? price
                  : (
                    <>
                      <span className="sm:hidden">{t("card.from", { price: formatKs(product.minPrice) })}</span>
                      <span className="hidden sm:inline">{price}</span>
                    </>
                  )}
            </p>
          </div>
          <div className="mt-1 flex min-h-[20px] items-center gap-1.5 text-[13px] text-muted-foreground">
            <span className="flex shrink-0 gap-1" aria-label={t("card.coloursAria", { colours: colors.join(", ") })}>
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
      {/* Desktop: the action row rests a touch low and slides up on
          card hover (space is always reserved — no layout shift).
          Mobile: always in place, exactly as the 2026-12-14 fix. */}
      <div className="mt-auto flex gap-2 pt-2 transition-transform duration-300 ease-out sm:translate-y-1 sm:group-hover:translate-y-0">
        <Button
          type="button"
          size="sm"
          disabled={soldOut}
          onClick={() => setQuickAddOpen(true)}
          className="h-11 min-h-[46px] min-w-0 flex-1 rounded px-1.5 text-[11px] font-extrabold uppercase tracking-[0.06em] hover:bg-brand sm:px-4 sm:text-xs sm:tracking-[0.18em]"
        >
          {soldOut ? t("card.soldOut") : t("card.quickAdd")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          aria-pressed={isSaved}
          aria-label={isSaved ? t("card.saved") : t("card.save")}
          onClick={() => {
            setHeartPop((n) => n + 1);
            onToggleSave?.();
          }}
          className={cn(
            "h-11 min-h-[46px] shrink-0 rounded border-[1.5px] px-3 text-[11px] font-extrabold uppercase tracking-[0.06em] sm:px-4 sm:text-xs sm:tracking-[0.18em]",
            isSaved
              ? "border-brand bg-brand-soft text-brand"
              : "border-ink",
          )}
        >
          <motion.span
            key={heartPop}
            initial={{ scale: heartPop === 0 ? 1 : 0.55 }}
            animate={{ scale: 1 }}
            transition={SOFT_SPRING}
            className="inline-flex"
          >
            <Heart className={cn("size-4", isSaved && "fill-brand text-brand")} />
          </motion.span>
          {/* Heart-only below sm: the SAVE label + wide tracking
              overflowed the mobile card into its neighbour. */}
          <span className="hidden sm:inline">{t("card.save")}</span>
        </Button>
      </div>
      <AnimatePresence>
        {quickAddOpen && (
          <QuickAddModal
            key="quick-add"
            product={product}
            onClose={() => setQuickAddOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
