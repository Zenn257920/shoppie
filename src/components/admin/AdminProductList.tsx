"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatKs, variantPrice, type ProductWithVariants } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { EditProductForm } from "./EditProductForm";

/**
 * Admin product list (client part): the stock list plus an Edit affordance
 * and a Delete button per product. Edit expands the shared edit form
 * inline under the row; Delete needs two clicks (Delete → "Confirm
 * delete?") so a slip can't wipe a product — no Dialog component is
 * installed and no new dependency is allowed.
 */
export function AdminProductList({
  products,
}: {
  products: ProductWithVariants[];
}) {
  const router = useRouter();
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
      router.refresh();
    } catch (e) {
      setDeleteError(
        e instanceof Error ? e.message : "Could not delete the product",
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <ul className="space-y-4">
      {products.map((p) => (
        <li
          key={p.id}
          className="rounded-[20px] border border-ink/10 bg-white p-4"
        >
          <div className="flex justify-between gap-2">
            <p className="font-medium">
              {p.name} · {p.category}
              {p.isSample && (
                <span className="ml-2 rounded-full bg-cream px-2 py-0.5 text-xs text-ink">
                  နမူနာ
                </span>
              )}
            </p>
            <p className="text-sm text-muted-foreground">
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
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => toggleEdit(p.id)}
            >
              {editingId === p.id ? "Hide edit form" : "Edit"}
            </Button>
            <Button
              type="button"
              variant={confirmDeleteId === p.id ? "secondary" : "ghost"}
              size="sm"
              className="text-destructive"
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
          {deleteError && confirmDeleteId === p.id && (
            <p className="mt-2 text-sm font-bold text-destructive">
              {deleteError}
            </p>
          )}

          {editingId === p.id && (
            <div className="mt-4 border-t border-ink/10 pt-4">
              <h3 className="font-display text-lg font-extrabold tracking-[-0.02em]">
                Edit {p.name}
              </h3>
              <EditProductForm
                key={p.id}
                product={p}
                onClose={() => setEditingId(null)}
              />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
