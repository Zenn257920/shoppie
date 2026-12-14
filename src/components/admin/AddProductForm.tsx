"use client";

import type { RefObject } from "react";
import { useRouter } from "next/navigation";
import {
  ProductFormFields,
  type ProductFormHandle,
  type ProductFormValues,
} from "./ProductFormFields";

/**
 * Admin add-product form — a thin wrapper around the shared
 * ProductFormFields (fields + validation + photo upload live there).
 * Posts to POST /api/admin/products, refreshes the list and closes
 * the drawer. Rendered inside ProductDrawer (list-first redesign,
 * 2026-12-14) — the drawer owns the heading and the sticky footer is
 * part of the form.
 */
export function AddProductForm({
  formRef,
  onClose,
}: {
  formRef?: RefObject<ProductFormHandle | null>;
  onClose: () => void;
}) {
  const router = useRouter();

  async function handleSubmit(values: ProductFormValues): Promise<string> {
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = (await res.json()) as { error?: string; name?: string };
    if (!res.ok) throw new Error(data.error ?? "Could not add the product");
    return `Added "${data.name ?? values.name}"`;
  }

  return (
    <ProductFormFields
      formRef={formRef}
      initial={{}}
      idPrefix="ap-"
      submitLabel="Add product"
      busyLabel="Adding…"
      cancelLabel="Cancel"
      onSubmit={handleSubmit}
      onSubmitted={() => {
        router.refresh();
        onClose();
      }}
      onCancel={onClose}
    />
  );
}
