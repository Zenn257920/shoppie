"use client";

import { useEffect, useState } from "react";
import type { ProductWithVariants } from "@/lib/utils";
import { ProductCard } from "./ProductCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/lib/i18n";
import {
  SHOP_CATEGORIES,
  matchesProductSearch,
  normalizeCategory,
} from "@/lib/product-search";
import { Reveal } from "./motion";

/** localStorage key for the SAVE toggle on product cards. */
const SAVED_KEY = "shoppie:saved:v1";

function readSaved(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SAVED_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

function validCategory(value: string): string {
  // "saved" is linkable (Profile → Saved items: /?category=saved)
  // even though it is not a shop category.
  if (value.trim().toLowerCase() === "saved") return "saved";
  const match = SHOP_CATEGORIES.find(
    (c) => c.toLowerCase() === value.trim().toLowerCase(),
  );
  return match ?? "all";
}

/**
 * Search + category chips + product grid (UX demo approved
 * 2026-12-19): one category system only — All / Men / Women /
 * Unisex / Kids. Legacy garment-type categories ("T-shirt") show
 * under Unisex via normalizeCategory; stored data is unchanged.
 * Search understands EN/မြန်မာ synonyms ("pants" → ဘောင်းဘီတို).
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
  const [category, setCategory] = useState(() =>
    validCategory(initialCategory),
  );

  useEffect(() => {
    setCategory(validCategory(initialCategory));
  }, [initialCategory]);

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
        // Private mode / full storage: toggle still works this visit.
      }
      return next;
    });
  }

  const filtered = products.filter((p) => {
    if (!matchesProductSearch(search, p)) return false;
    if (category === "saved") return savedIds.includes(p.id);
    return (
      category === "all" || normalizeCategory(p.category) === category
    );
  });

  const chips = [
    "all",
    ...SHOP_CATEGORIES,
    ...(savedIds.length > 0 ? ["saved"] : []),
  ];

  return (
    <section id="shop" className="mt-8 scroll-mt-24">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("home.searchPlaceholder")}
          className="h-11 flex-1"
        />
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
              className="min-h-11 shrink-0 border-[1.5px] border-ink px-4"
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
        <div className="grid grid-cols-2 items-stretch gap-x-[26px] gap-y-[18px] md:grid-cols-3 lg:grid-cols-4">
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
  );
}
