"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { formatKs, type ProductWithVariants } from "@/lib/utils";
import { VariantPicker } from "./VariantPicker";
import { Button } from "@/components/ui/button";
import { productPastel } from "./ProductCard";
import { useLanguage } from "@/lib/i18n";
import { motion } from "framer-motion";
import { EASE } from "./motion";

/**
 * QUICK ADD modal (Kestrel × Lunera — DESIGN.md §22): the same
 * size/colour picker as the product page, in a small dialog over the
 * grid — pick a variant, Add to cart, the modal closes. Esc or a tap
 * outside closes it without adding anything.
 *
 * Rendered through a portal to document.body: <main> carries an
 * entrance animation whose transform would otherwise become the
 * containing block for position:fixed and misplace the overlay.
 *
 * Motion (DESIGN.md §27): backdrop fades, panel pops scale
 * 0.96 → 1 with a small rise; AnimatePresence in ProductCard keeps
 * it mounted for the exit.
 */
export function QuickAddModal({
  product,
  onClose,
}: {
  product: ProductWithVariants;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const price =
    product.minPrice === product.maxPrice
      ? formatKs(product.minPrice)
      : `${formatKs(product.minPrice)} – ${formatKs(product.maxPrice)}`;

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: EASE }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={t("quickAdd.aria", { name: product.name })}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ duration: 0.35, ease: EASE }}
        className="w-full max-w-md rounded bg-surface p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`flex h-16 w-14 shrink-0 items-center justify-center overflow-hidden rounded font-display text-2xl font-extrabold text-ink/40 ${productPastel(product.category, 0)}`}
            >
              {product.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  loading="lazy"
                  decoding="async"
                  src={product.imageUrl}
                  alt=""
                  className="h-full w-full object-contain p-1"
                />
              ) : (
                product.name.charAt(0)
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate font-sans text-base font-extrabold">
                {product.name}
              </p>
              <p className="font-display font-bold">{price}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t("common.close")}
            onClick={onClose}
          >
            <X />
          </Button>
        </div>
        <VariantPicker product={product} onAdded={onClose} />
      </motion.div>
    </motion.div>,
    document.body,
  );
}
