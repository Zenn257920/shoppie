"use client";

import { useMemo, useState } from "react";
import type { ProductWithVariants } from "@/lib/utils";
import { ProductCard } from "./ProductCard";
import { Button } from "@/components/ui/button";

/** Client-side search + category filter over the server-fetched list. */
export function ShopHome({ products }: { products: ProductWithVariants[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");

  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category))],
    [products],
  );

  const filtered = products.filter((p) => {
    const matchesSearch =
      search.trim() === "" ||
      p.name.toLowerCase().includes(search.trim().toLowerCase());
    const matchesCategory = category === "all" || p.category === category;
    return matchesSearch && matchesCategory;
  });

  return (
    <div>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products…"
          className="flex-1 rounded-full border border-ink/15 bg-white px-4 py-2 text-ink outline-none focus:border-ink"
        />
        <div className="flex flex-wrap gap-2" aria-label="Category filter">
          {["all", ...categories].map((c) => (
            <Button
              key={c}
              type="button"
              size="sm"
              variant={category === c ? "default" : "secondary"}
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
            >
              {c === "all" ? "All categories" : c}
            </Button>
          ))}
        </div>
      </div>
      {filtered.length === 0 ? (
        <p className="py-12 text-center text-muted-foreground">
          No products match — try a different search.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {filtered.map((p, index) => (
            <ProductCard key={p.id} product={p} index={index} />
          ))}
        </div>
      )}
    </div>
  );
}
