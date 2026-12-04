"use client";

import { Fragment, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { formatKs, variantPrice, type ProductWithVariants } from "@/lib/utils";
import { productPastel } from "@/components/shop/ProductCard";
import { showErrorToast, showToast } from "@/store/uiSlice";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EditProductForm } from "./EditProductForm";

/**
 * Admin product list (client part): the stock list plus an Edit affordance
 * and a Delete button per product. Edit expands the shared edit form
 * inline under the row; Delete needs two clicks (Delete → "Confirm
 * delete?") so a slip can't wipe a product — no Dialog component is
 * installed and no new dependency is allowed.
 *
 * Layout (DESIGN.md §13): a proper table on desktop, card rows on
 * mobile. Both share the same state and handlers.
 */
export function AdminProductList({
  products,
}: {
  products: ProductWithVariants[];
}) {
  const router = useRouter();
  const dispatch = useDispatch();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function toggleEdit(productId: string) {
    setConfirmDeleteId(null);
    setDeleteError(null);
    setEditingId((current) => (current === productId ? null : productId));
  }

  async function handleDelete(product: ProductWithVariants) {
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
  }

  function editForm(product: ProductWithVariants) {
    return (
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
    );
  }

  function actionButtons(product: ProductWithVariants) {
    return (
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
    );
  }

  function priceRange(product: ProductWithVariants) {
    return product.minPrice === product.maxPrice
      ? formatKs(product.minPrice)
      : `${formatKs(product.minPrice)} – ${formatKs(product.maxPrice)}`;
  }

  return (
    <div>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-[20px] border border-ink/10 bg-white md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-ink/10 text-muted-foreground">
              <th className="px-4 py-3 font-bold">Product</th>
              <th className="px-4 py-3 font-bold">Variants</th>
              <th className="px-4 py-3 font-bold">Stock</th>
              <th className="px-4 py-3 font-bold">Price</th>
              <th className="px-4 py-3 font-bold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p, index) => (
              <Fragment key={p.id}>
                <tr className="border-b border-ink/10 align-top">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-12 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg font-display text-lg font-extrabold text-ink/40 ${productPastel(p.category, index)}`}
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
                  </td>
                  <td className="px-4 py-3">
                    <ul className="space-y-0.5 text-muted-foreground">
                      {p.variants.map((v) => (
                        <li key={v.id}>
                          {v.size} · {v.color} — {formatKs(variantPrice(p, v))} · stock{" "}
                          {v.stock}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="px-4 py-3 font-bold">{p.totalStock}</td>
                  <td className="px-4 py-3 font-bold">{priceRange(p)}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {actionButtons(p)}
                    </div>
                    {deleteError && confirmDeleteId === p.id && (
                      <p className="mt-2 text-xs font-bold text-destructive">
                        {deleteError}
                      </p>
                    )}
                  </td>
                </tr>
                {editingId === p.id && (
                  <tr className="border-b border-ink/10 bg-cream/60">
                    <td colSpan={5} className="px-4 py-4">
                      {editForm(p)}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <ul className="space-y-4 md:hidden">
        {products.map((p) => (
          <li
            key={p.id}
            className="rounded-[20px] border border-ink/10 bg-white p-4"
          >
            <div className="flex justify-between gap-2">
              <p className="min-w-0 font-medium">
                {p.name} · {p.category}
                {p.isSample && (
                  <span className="ml-2 rounded-full bg-cream px-2 py-0.5 text-xs text-ink">
                    နမူနာ
                  </span>
                )}
              </p>
              <p className="shrink-0 text-sm text-muted-foreground">
                {p.totalStock} in stock
              </p>
            </div>
            <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
              {p.variants.map((v) => (
                <li key={v.id}>
                  {v.size} · {v.color} — {formatKs(variantPrice(p, v))} · stock{" "}
                  {v.stock}
                </li>
              ))}
            </ul>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {actionButtons(p)}
            </div>
            {deleteError && confirmDeleteId === p.id && (
              <p className="mt-2 text-sm font-bold text-destructive">
                {deleteError}
              </p>
            )}

            {editingId === p.id && (
              <div className="mt-4 border-t border-ink/10 pt-4">
                {editForm(p)}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
