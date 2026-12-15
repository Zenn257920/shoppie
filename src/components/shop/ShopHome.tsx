"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import type { ProductWithVariants } from "@/lib/utils";
import { ProductCard, productPastel } from "./ProductCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";
import { Reveal } from "./motion";

/** localStorage key for the SAVE toggle on product cards. */
const SAVED_KEY = "shoppie:saved:v1";

function readSaved(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SAVED_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** Small numbered eyebrow over a section title (DESIGN.md §22). */
function Eyebrow({ index, label }: { index: string; label: string }) {
  return (
    <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-muted-foreground">
      <span className="text-brand">{index}</span> / {label}
    </p>
  );
}

/**
 * Client-side search + category filter over the server-fetched list,
 * plus the numbered editorial sections (DESIGN.md §22):
 * 01 category tiles, 02 the product grid.
 *
 * `initialCategory` comes from the URL (?category=…) so footer links
 * can land on a filtered grid; an unknown category falls back to all.
 */
export function ShopHome({
  products,
  initialCategory = "all",
}: {
  products: ProductWithVariants[];
  initialCategory?: string;
}) {
  const { t } = useLanguage();
  const [search, setSearch] = useState("");
  const [savedIds, setSavedIds] = useState<string[]>(() => readSaved());
  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category))],
    [products],
  );
  const [category, setCategory] = useState(() =>
    categories.includes(initialCategory) ? initialCategory : "all",
  );

  // The home page is a server component: navigating between
  // /?category=Men and /?category=Women re-renders it without
  // remounting this client component, so a new prop must sync in.
  useEffect(() => {
    setCategory(
      categories.includes(initialCategory) ? initialCategory : "all",
    );
  }, [initialCategory, categories]);

  // Saved ids live in localStorage only — no account, no backend.
  useEffect(() => {
    setSavedIds(readSaved());
  }, []);

  function toggleSave(productId: string) {
    setSavedIds((prev) => {
      const next = prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
      try {
        window.localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      } catch {
        // Private mode / full storage: the toggle still works for
        // this visit, it just won't persist.
      }
      return next;
    });
  }

  const filtered = products.filter((p) => {
    const matchesSearch =
      search.trim() === "" ||
      p.name.toLowerCase().includes(search.trim().toLowerCase());
    if (!matchesSearch) return false;
    if (category === "saved") return savedIds.includes(p.id);
    return category === "all" || p.category === category;
  });

  function pickCategory(c: string) {
    setCategory(c);
    document
      .getElementById("shop")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const chips = ["all", ...categories, ...(savedIds.length > 0 ? ["saved"] : [])];

  return (
    <div>
      {/* 01 / Shop by category — one tile per category, with a real
          product photo (or a pastel panel) and the product count.
          Tapping a tile filters the grid below. */}
      <section id="categories" className="mt-12 scroll-mt-24">
        <Reveal>
          <Eyebrow index="01" label={t("home.categoriesEyebrow")} />
          <h2 className="mt-2 font-serif text-[clamp(34px,5vw,52px)] font-semibold leading-tight">
            {t("home.categoriesTitleA")}
            <em className="italic text-brand">{t("home.categoriesTitleAccent")}</em>
          </h2>
        </Reveal>
        {/* Two columns even on mobile (2026-12-14): tiles sit side
            by side with identical aspect boxes, so image sizes
            match; the old full-width stacked aspect-video tiles
            cropped portrait clothes photos hard. */}
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {categories.map((c, tileIndex) => {
            const inCategory = products.filter((p) => p.category === c);
            const withPhoto = inCategory.find((p) => p.imageUrl);
            const active = category === c;
            return (
              <Reveal key={c} delay={tileIndex * 0.07}>
              <button
                type="button"
                onClick={() => pickCategory(c)}
                aria-pressed={active}
                className={cn(
                  "group block w-full text-left transition-transform duration-150 active:scale-[0.98]",
                  active && "outline-2 outline-brand",
                )}
              >
                <span
                  className={cn(
                    "relative block aspect-[4/5] w-full overflow-hidden rounded sm:aspect-[4/4.6]",
                    withPhoto
                      ? "bg-panel"
                      : productPastel(c, 0),
                  )}
                >
                  {withPhoto?.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={withPhoto.imageUrl}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center font-display text-6xl font-extrabold text-ink/40">
                      {c.charAt(0)}
                    </span>
                  )}
                </span>
                <span className="mt-3 flex items-center justify-between gap-2">
                  <span className="min-w-0">
                    <span className="block truncate font-display text-xl font-bold leading-tight sm:text-2xl">
                      {c}
                    </span>
                    <span className="mt-0.5 block text-[12.5px] text-muted-foreground">
                      {t(
                        inCategory.length === 1
                          ? "home.productCountOne"
                          : "home.productCountMany",
                        { count: inCategory.length },
                      )}
                    </span>
                  </span>
                  <span className="flex size-[38px] shrink-0 items-center justify-center rounded-full bg-brand text-white transition-colors group-hover:bg-brand-deep">
                    <ArrowRight className="size-5" />
                  </span>
                </span>
              </button>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* 02 / The most reached for — search + category chips + grid. */}
      <section id="shop" className="mt-12 scroll-mt-24">
        <div className="mb-4 flex items-end justify-between gap-4">
          <Reveal>
            <Eyebrow index="02" label={t("home.editEyebrow")} />
            <h2 className="mt-2 font-serif text-[clamp(34px,5vw,52px)] font-semibold leading-tight">
              {t("home.editTitleA")}
              <em className="italic text-brand">{t("home.editTitleAccent")}</em>
            </h2>
          </Reveal>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setCategory("all");
            }}
            className="hidden shrink-0 pb-1 text-sm font-bold underline decoration-brand decoration-2 underline-offset-4 sm:block"
          >
            {t("home.viewAll")}
          </button>
        </div>
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("home.searchPlaceholder")}
            className="flex-1"
          />
          {/* Mobile: one horizontally scrolling row of pills (no wrap, no
              page overflow, hidden scrollbar). Desktop: pills wrap. */}
          <div
            className="flex flex-nowrap gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden"
            aria-label={t("home.categoryFilterAria")}
          >
            {chips.map((c) => (
              <Button
                key={c}
                type="button"
                size="sm"
                variant={category === c ? "default" : "secondary"}
                onClick={() => setCategory(c)}
                aria-pressed={category === c}
                className="shrink-0 border-[1.5px] border-ink"
              >
                {c === "all"
                  ? t("home.allCategories")
                  : c === "saved"
                    ? t("home.savedChip", { count: savedIds.length })
                    : c}
              </Button>
            ))}
          </div>
        </div>
        {filtered.length === 0 ? (
          <p className="py-12 text-center text-muted-foreground">
            {category === "saved" ? t("home.noSaved") : t("home.noMatch")}
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-x-[26px] gap-y-[18px] md:grid-cols-3 lg:grid-cols-4">
            {filtered.map((p, index) => (
              <Reveal key={p.id} delay={(index % 4) * 0.06} className="h-full">
                <ProductCard
                  product={p}
                  index={index}
                  isSaved={savedIds.includes(p.id)}
                  onToggleSave={() => toggleSave(p.id)}
                />
              </Reveal>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
