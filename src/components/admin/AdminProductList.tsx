"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import {
  type ColumnDef,
  type FilterFn,
  type Row,
} from "@tanstack/react-table";
import { formatKs, variantPrice, type ProductWithVariants } from "@/lib/utils";
import { productPastel } from "@/components/shop/ProductCard";
import { showErrorToast, showToast } from "@/store/uiSlice";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DataTable,
  sortableHeader,
} from "@/components/ui/data-table";
import { EditProductForm } from "./EditProductForm";

/** A variant at or below this stock is flagged low (0 = sold out). */
const LOW_STOCK_THRESHOLD = 3;

/**
 * Stock warning badge for one variant (Batch 1, item 6a): sold out at
 * 0, low stock at 1–3, nothing above that. Brand orange for low,
 * strawberry/destructive for sold out — design tokens only.
 */
function variantStockBadge(stock: number) {
  if (stock === 0) {
    return (
      <Badge className="bg-strawberry text-destructive">Sold out</Badge>
    );
  }
  if (stock <= LOW_STOCK_THRESHOLD) {
    return (
      <Badge className="bg-brand-soft text-brand-deep">Low stock</Badge>
    );
  }
  return null;
}

/**
 * Product-level stock warning for the list row / mobile card, so a
 * low variant is visible without expanding the row: "Sold out" when
 * the whole product is out, otherwise how many variants are low
 * (sold-out variants count as low here; the expanded lines show the
 * per-variant detail).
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

/** Global search: product name, category, variant size / colour. */
const productFilterFn: FilterFn<ProductWithVariants> = (
  row,
  _columnId,
  query,
) => {
  const p = row.original;
  const haystack = [
    p.name,
    p.category,
    ...p.variants.flatMap((v) => [v.size, v.color]),
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(String(query).toLowerCase());
};

/**
 * Admin product list (client part): the stock list plus an Edit affordance
 * and a Delete button per product. Edit expands the shared edit form
 * inline under the row; Delete needs two clicks (Delete → "Confirm
 * delete?") so a slip can't wipe a product — no Dialog component is
 * installed.
 *
 * TanStack Table (DESIGN.md §16): sortable Product / Stock / Price,
 * global search, pagination, row expansion for the per-variant lines.
 * Mobile cards are the same table rows — search and sort apply on
 * mobile too.
 */
/**
 * True at the md breakpoint and up (where DataTable shows the desktop
 * table instead of mobile cards). The edit form must mount in exactly
 * ONE of those two containers: DataTable renders both containers in
 * the DOM (CSS-hidden), so rendering the form in both created two
 * independent form instances with separate state. Uploading a photo
 * in the visible instance left the hidden twin holding the old photo;
 * crossing the breakpoint (window resize / zoom) then showed the
 * stale twin, and pressing Save there wrote the OLD photo back to the
 * DB (Kaung, 2026-12-14: "whatever photo I upload, the cartoon photo
 * stays"). Gating on the breakpoint keeps a single instance; the
 * form only mounts after an Edit click, so the initial value never
 * affects SSR/hydration markup.
 */
function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(true);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    const update = () => setIsDesktop(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return isDesktop;
}

export function AdminProductList({
  products,
}: {
  products: ProductWithVariants[];
}) {
  const router = useRouter();
  const dispatch = useDispatch();
  const isDesktop = useIsDesktop();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const toggleEdit = useCallback((productId: string) => {
    setConfirmDeleteId(null);
    setDeleteError(null);
    setEditingId((current) => (current === productId ? null : productId));
  }, []);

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

  const editForm = useCallback(
    (product: ProductWithVariants) => (
      <div>
        <h3 className="font-display text-lg font-extrabold tracking-[-0.02em]">
          Edit {product.name}
        </h3>
        <EditProductForm
          key={product.id}
          product={product}
          onClose={() => setEditingId(null)}
        />
      </div>
    ),
    [],
  );

  const actionButtons = useCallback(
    (product: ProductWithVariants) => (
      <>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => toggleEdit(product.id)}
        >
          {editingId === product.id ? "Hide edit form" : "Edit"}
        </Button>
        <Button
          type="button"
          variant={confirmDeleteId === product.id ? "secondary" : "ghost"}
          size="sm"
          className="text-destructive"
          disabled={deletingId === product.id}
          onClick={() => handleDelete(product)}
        >
          {deletingId === product.id
            ? "Deleting…"
            : confirmDeleteId === product.id
              ? "Confirm delete?"
              : "Delete"}
        </Button>
      </>
    ),
    [confirmDeleteId, deletingId, editingId, handleDelete, toggleEdit],
  );

  const priceRange = useCallback((product: ProductWithVariants) => {
    return product.minPrice === product.maxPrice
      ? formatKs(product.minPrice)
      : `${formatKs(product.minPrice)} – ${formatKs(product.maxPrice)}`;
  }, []);

  const columns = useMemo<ColumnDef<ProductWithVariants, unknown>[]>(
    () => [
      {
        id: "product",
        header: sortableHeader<ProductWithVariants>("Product"),
        accessorFn: (p) => p.name,
        cell: ({ row }) => {
          const p = row.original;
          return (
            <div className="flex items-center gap-3">
              <div
                className={`flex h-12 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg font-display text-lg font-extrabold text-ink/40 ${productPastel(p.category, row.index)}`}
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
              <div>
                <p className="font-bold">{p.name}</p>
                <p className="text-muted-foreground">{p.category}</p>
                {p.isSample && <Badge className="mt-1">နမူနာ</Badge>}
              </div>
            </div>
          );
        },
      },
      {
        id: "variants",
        header: "Variants",
        accessorFn: (p) => p.variants.length,
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {row.original.variants.length} variant
            {row.original.variants.length === 1 ? "" : "s"}
          </span>
        ),
      },
      {
        accessorKey: "totalStock",
        header: sortableHeader<ProductWithVariants>("Stock"),
        meta: { align: "right" },
        cell: ({ row }) => (
          <span className="flex flex-col items-end gap-1">
            <span className="font-bold">{row.original.totalStock}</span>
            {productStockBadge(row.original)}
          </span>
        ),
      },
      {
        id: "price",
        header: sortableHeader<ProductWithVariants>("Price"),
        accessorFn: (p) => p.minPrice,
        meta: { align: "right" },
        cell: ({ row }) => (
          <span className="font-bold">{priceRange(row.original)}</span>
        ),
      },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => {
          const p = row.original;
          return (
            <div>
              <div className="flex flex-wrap gap-2">{actionButtons(p)}</div>
              {deleteError && confirmDeleteId === p.id && (
                <p className="mt-2 text-xs font-bold text-destructive">
                  {deleteError}
                </p>
              )}
            </div>
          );
        },
      },
    ],
    [actionButtons, confirmDeleteId, deleteError, priceRange],
  );

  function variantLines(product: ProductWithVariants) {
    return (
      <ul className="space-y-1 text-sm text-muted-foreground">
        {product.variants.map((v) => (
          <li key={v.id} className="flex flex-wrap items-center gap-2">
            <span>
              {v.size} · {v.color} — {formatKs(variantPrice(product, v))} ·
              stock {v.stock}
            </span>
            {variantStockBadge(v.stock)}
          </li>
        ))}
      </ul>
    );
  }

  function mobileCard(row: Row<ProductWithVariants>) {
    const p = row.original;
    return (
      <div className="rounded-[20px] border border-ink/10 bg-white p-4">
        <div className="flex justify-between gap-2">
          <p className="min-w-0 font-medium">
            {p.name} · {p.category}
            {p.isSample && (
              <span className="ml-2 rounded-full bg-cream px-2 py-0.5 text-xs text-ink">
                နမူနာ
              </span>
            )}
          </p>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <p className="text-sm text-muted-foreground">
              {p.totalStock} in stock
            </p>
            {productStockBadge(p)}
          </div>
        </div>
        <div className="mt-2">{variantLines(p)}</div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {actionButtons(p)}
        </div>
        {deleteError && confirmDeleteId === p.id && (
          <p className="mt-2 text-sm font-bold text-destructive">
            {deleteError}
          </p>
        )}
      </div>
    );
  }

  return (
    <DataTable
      columns={columns}
      data={products}
      searchPlaceholder="Search products…"
      globalFilterFn={productFilterFn}
      renderExpandedRow={(row) => (
        <div>
          <p className="mb-1 text-xs font-bold text-muted-foreground">
            Variants — size · colour — price · stock
          </p>
          {variantLines(row.original)}
        </div>
      )}
      renderExtraRow={(row) =>
        isDesktop && editingId === row.original.id
          ? editForm(row.original)
          : null
      }
      renderMobileCard={mobileCard}
      renderMobileExtra={(row) =>
        !isDesktop && editingId === row.original.id ? (
          <div className="mt-4 rounded-[20px] border border-ink/10 bg-white p-4">
            {editForm(row.original)}
          </div>
        ) : null
      }
    />
  );
}
