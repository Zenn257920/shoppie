"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { pastels } from "./ProductCard";
import { useLanguage } from "@/lib/i18n";
import { motion } from "framer-motion";
import { EASE } from "./motion";

/**
 * Hero gallery (Kestrel × Lunera — DESIGN.md §22): the shop's real
 * product photos in a row, every image the SAME height
 * (aspect-[3/4] — Kaung asked for equal sizes on 2026-12-14; the
 * demo's arc stagger, outer shorter / inner taller, is retired),
 * with prev/next buttons and a 01 / 04 counter. Products without a
 * photo yet fill the remaining slots as pastel panels with their
 * first letter (same rule as the product card). Nothing here is a
 * stock or AI image: every slot comes from the live product list.
 */
export type GallerySlot = {
  src: string | null;
  alt: string;
  name: string;
  pastelIndex: number;
};

export function HeroGallery({ slots }: { slots: GallerySlot[] }) {
  const { t } = useLanguage();
  const [offset, setOffset] = useState(0);
  if (slots.length === 0) return null;
  const n = slots.length;
  const visible = slots.map((_, i) => slots[(offset + i) % n]);

  return (
    <div className="mx-auto mt-10 max-w-3xl">
      <div className="flex items-end gap-2 sm:gap-3">
        {visible.map((slot, i) => (
          // Staggered fade + scale on load (DESIGN.md §27); paging
          // re-keys the slots, so the row re-settles gently instead
          // of snapping. Equal heights are untouched — transform only.
          <motion.div
            key={`${slot.name}-${i}`}
            initial={{ opacity: 0, scale: 0.97, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.45 + i * 0.09, ease: EASE }}
            className={`relative aspect-[3/4] flex-1 overflow-hidden rounded-[26px] border-[3px] border-white shadow-[0_10px_30px_rgba(23,20,15,0.12)] ${
              slot.src ? "" : pastels[slot.pastelIndex % pastels.length]
            }`}
          >
            {slot.src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={slot.src}
                alt={slot.alt}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <span className="absolute inset-0 flex items-center justify-center font-display text-4xl font-extrabold text-ink/40 sm:text-6xl">
                {slot.name.charAt(0)}
              </span>
            )}
          </motion.div>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-center gap-3">
        <button
          type="button"
          aria-label={t("gallery.prev")}
          onClick={() => setOffset((o) => (o - 1 + n) % n)}
          className="flex size-10 items-center justify-center rounded-full border border-line bg-surface text-ink transition-[color,border-color,transform] duration-150 hover:border-ink active:scale-95"
        >
          <ChevronLeft className="size-5" />
        </button>
        <span className="font-display text-[17px] font-bold tabular-nums">
          {String(offset + 1).padStart(2, "0")} /{" "}
          {String(n).padStart(2, "0")}
        </span>
        <button
          type="button"
          aria-label={t("gallery.next")}
          onClick={() => setOffset((o) => (o + 1) % n)}
          className="flex size-10 items-center justify-center rounded-full border border-line bg-surface text-ink transition-[color,border-color,transform] duration-150 hover:border-ink active:scale-95"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>
    </div>
  );
}
