"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { formatKs, variantPrice, type ProductWithVariants } from "@/lib/utils";
import { productPastel } from "@/components/shop/ProductCard";
import { showErrorToast, showToast } from "@/store/uiSlice";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { AddProductForm } from "./AddProductForm";
import { EditProductForm } from "./EditProductForm";
import { ProductDrawer } from "./ProductDrawer";
import type { ProductFormHandle } from "./ProductFormFields";

/** A variant at or below this stock is flagged low (0 = sold out). */
const LOW_STOCK_THRESHOLD = 3;

function hasLowStock(product: ProductWithVariants): boolean {
  return product.variants.some((v) => v.stock <= LOW_STOCK_THRESHOLD);
}

/**
 * Product-level stock warning for the list row, so a low variant is
 * visible without opening the product: "Sold out" when the whole
 * product is out, otherwise how many variants are low.
 */
function productStockBadge(product: ProductWithVariants) {
  if (product.totalStock === 0) {
    return (
      <Badge className="bg-strawberry text-destructive">Sold out</Badge>
    );
  }
  const lowCount = product.variants.filter(
    (v) => v.stock <= LOW_STOCK_THRESHOLD,
  ).length;
  if (lowCount === 0) return null;
  return (
    <Badge className="bg-brand-soft text-brand-deep">
      {lowCount} low stock
    </Badge>
  );
}

/**
 * Admin Products (redesign approved by Kaung 2026-12-14, demo first):
 * list-first page — no form on the page. Summary strip, search and
 * "+ Add product" on top; Add/Edit open a slide-over drawer
 * (ProductDrawer) holding the one shared form. Exactly one form
 * instance exists at a time: the drawer is a single fixed element,
 * responsive by CSS only — the old inline edit form rendered in both
 * the desktop table and the mobile cards and the stale twin
 * overwrote photo saves (2026-12-14).
 *
 * Delete keeps the two-click confirm (Delete → "Confirm delete?").
 */
export function AdminProductList({
  products,
}: {
  products: ProductWithVariants[];
}) {
  const router = useRouter();
  const dispatch = useDispatch();
  const [query, setQuery] = useState("");
  const [drawer, setDrawer] = useState<
    | { mode: "add" }
    | { mode: "edit"; product: ProductWithVariants }
    | null
  >(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  /** Guarded close (unsaved-changes confirm) lives in the form. */
  const formRef = useRef<ProductFormHandle | null>(null);

  const requestCloseDrawer = useCallback(() => {
    if (formRef.current) {
      formRef.current.requestClose();
    } else {
      setDrawer(null);
    }
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      [p.name, p.category, ...p.variants.flatMap((v) => [v.size, v.color])]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [products, query]);

  const summary = useMemo(
    () => ({
      total: products.length,
      lowStock: products.filter(hasLowStock).length,
      totalStock: products.reduce((sum, p) => sum + p.totalStock, 0),
    }),
    [products],
  );

  const handleDelete = useCallback(
    async (product: ProductWithVariants) => {
      if (confirmDeleteId !== product.id) {
        setDeleteError(null);
        setConfirmDeleteId(product.id);
        return;
      }
      setDeletingId(product.id);
      setDeleteError(null);
      try {
        const res = await fetch(`/api/admin/products/${product.id}`, {
          method: "DELETE",
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          throw new Error(data.error ?? "Could not delete the product");
        }
        setConfirmDeleteId(null);
        dispatch(showToast(`Deleted "${product.name}"`));
        router.refresh();
      } catch (e) {
        const message =
          e instanceof Error ? e.message : "Could not delete the product";
        setDeleteError(message);
        dispatch(showErrorToast(message));
      } finally {
        setDeletingId(null);
      }
    },
    [confirmDeleteId, dispatch, router],
  );

  function priceRange(product: ProductWithVariants) {
    return product.minPrice === product.maxPrice
      ? formatKs(product.minPrice)
      : `${formatKs(product.minPrice)} – ${formatKs(product.maxPrice)}`;
  }

  function variantSummary(product: ProductWithVariants) {
    return product.variants
      .map(
        (v) =>
          `${v.size} · ${v.color} — ${formatKs(variantPrice(product, v))} · stock ${v.stock}`,
      )
      .join("  |  ");
  }

  return (
    <div>
      {/* Summary strip */}
      <div className="mb-3.5 flex flex-wrap gap-2">
        <div className="flex items-baseline gap-2 rounded-lg border border-ink/10 bg-white px-3.5 py-2">
          <b className="font-display text-xl font-extrabold">{summary.total}</b>
          <span className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
            Products
          </span>
        </div>
        <div className="flex items-baseline gap-2 rounded-lg border border-ink/10 bg-white px-3.5 py-2">
          <b
            className={`font-display text-xl font-extrabold ${
              summary.lowStock > 0 ? "text-brand-deep" : ""
            }`}
          >
            {summary.lowStock}
          </b>
          <span className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
            Low stock
          </span>
        </div>
        <div className="flex items-baseline gap-2 rounded-lg border border-ink/10 bg-white px-3.5 py-2">
          <b className="font-display text-xl font-extrabold">
            {summary.totalStock}
          </b>
          <span className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
            Total stock
          </span>
        </div>
      </div>

      {/* Search + Add */}
      <div className="mb-3 flex flex-col gap-2.5 sm:flex-row">
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products…"
          aria-label="Search products"
          className="flex-1 rounded-lg"
        />
        <Button
          type="button"
          variant="accent"
          className="w-full rounded-lg sm:w-auto"
          onClick={() => {
            setConfirmDeleteId(null);
            setDrawer({ mode: "add" });
          }}
        >
          + Add product
        </Button>
      </div>

      {/* Product list */}
      <div className="overflow-hidden rounded-xl border border-ink/10 bg-white">
        <div className="hidden grid-cols-[56px_1fr_150px_170px_170px] items-center gap-3 bg-cream px-4 py-2.5 text-[11.5px] font-extrabold tracking-wide text-muted-foreground uppercase md:grid">
          <div />
          <div>Product</div>
          <div>Price</div>
          <div>Stock</div>
          <div className="text-right">Actions</div>
        </div>
        {filtered.length === 0 ? (
          <p className="px-4 py-9 text-center font-bold text-muted-foreground">
            {products.length === 0
              ? "No products yet — tap + Add product to add the first one."
              : "No products match your search."}
          </p>
        ) : (
          filtered.map((p, index) => (
            <div
              key={p.id}
              className="flex items-start gap-3 border-t border-ink/10 px-3.5 py-3 first:border-t-0 md:grid md:grid-cols-[56px_1fr_150px_170px_170px] md:items-center md:px-4"
            >
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg font-display text-lg font-extrabold text-ink/40 ${productPastel(p.category, index)}`}
              >
                {p.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.imageUrl}
                    alt={p.name}
                    className="h-full w-full object-contain p-1"
                  />
                ) : (
                  p.name.charAt(0)
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-extrabold">
                  {p.name}
                  {p.isSample && <Badge>နမူနာ</Badge>}
                </p>
                <p className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] font-semibold text-muted-foreground">
                  <span>{p.category}</span>
                  <span>
                    {p.variants.length} variant
                    {p.variants.length === 1 ? "" : "s"}
                  </span>
                  <span className="md:hidden">
                    <b className="text-ink">{priceRange(p)}</b> · {p.totalStock}{" "}
                    in stock
                  </span>
                  <span className="md:hidden">{productStockBadge(p)}</span>
                </p>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {variantSummary(p)}
                </p>
                {deleteError && confirmDeleteId === p.id && (
                  <p className="mt-1 text-xs font-bold text-destructive">
                    {deleteError}
                  </p>
                )}
              </div>
              <div className="hidden font-bold md:block">{priceRange(p)}</div>
              <div className="hidden md:block">
                <span className="flex flex-col items-start gap-1">
                  <span className="font-bold">{p.totalStock}</span>
                  {productStockBadge(p)}
                </span>
              </div>
              <div className="flex shrink-0 flex-col gap-2 md:flex-row md:justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="rounded-lg"
                  onClick={() => {
                    setConfirmDeleteId(null);
                    setDeleteError(null);
                    setDrawer({ mode: "edit", product: p });
                  }}
                >
                  Edit
                </Button>
                <Button
                  type="button"
                  variant={confirmDeleteId === p.id ? "secondary" : "ghost"}
                  size="sm"
                  className="rounded-lg text-destructive"
                  disabled={deletingId === p.id}
                  onClick={() => handleDelete(p)}
                >
                  {deletingId === p.id
                    ? "Deleting…"
                    : confirmDeleteId === p.id
                      ? "Confirm delete?"
                      : "Delete"}
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit drawer — one form instance, responsive by CSS. */}
      {drawer?.mode === "add" && (
        <ProductDrawer
          title="Add product"
          subtitle="New product for the shop"
          onClose={requestCloseDrawer}
        >
          <AddProductForm
            formRef={formRef}
            onClose={() => setDrawer(null)}
          />
        </ProductDrawer>
      )}
      {drawer?.mode === "edit" && (
        <ProductDrawer
          title={`Edit ${drawer.product.name}`}
          subtitle={`${drawer.product.category} · ${priceRange(drawer.product)}`}
          onClose={requestCloseDrawer}
        >
          <EditProductForm
            key={drawer.product.id}
            product={drawer.product}
            formRef={formRef}
            onClose={() => setDrawer(null)}
          />
        </ProductDrawer>
      )}
    </div>
  );
}
