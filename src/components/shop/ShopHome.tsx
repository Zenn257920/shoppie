"use client";

import { useMemo, useState } from "react";
import type { ProductWithVariants } from "@/lib/utils";
import { ProductCard } from "./ProductCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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
    <div id="products" className="scroll-mt-24">
      <div className="mb-4">
        <h2 className="font-display text-2xl font-extrabold tracking-[-0.02em]">
          New arrivals
        </h2>
        {/* <p className="text-sm text-muted-foreground">ပစ္စည်းအသစ်များ</p> */}
      </div>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products…"
          className="flex-1"
        />
        {/* Mobile: one horizontally scrolling row of pills (no wrap, no
            page overflow, hidden scrollbar). Desktop: pills wrap. */}
        <div
          className="flex flex-nowrap gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden"
          aria-label="Category filter"
        >
          {["all", ...categories].map((c) => (
            <Button
              key={c}
              type="button"
              size="sm"
              variant={category === c ? "default" : "secondary"}
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
              className="shrink-0"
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
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
          {filtered.map((p, index) => (
            <ProductCard key={p.id} product={p} index={index} />
          ))}
        </div>
      )}
    </div>
  );
}
