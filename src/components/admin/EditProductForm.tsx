"use client";

import type { RefObject } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  ProductFormFields,
  type ProductFormHandle,
  type ProductFormValues,
} from "./ProductFormFields";
import type { ProductWithVariants } from "@/lib/utils";

/**
 * Admin edit-product form — the same shared ProductFormFields as the add
 * form, pre-filled from the product. Saves with PATCH
 * /api/admin/products/[id]; variant rows keep their DB id so the API can
 * tell updates from new rows, and rows removed from the list are deleted
 * (the API refuses that when an active order references the variant).
 *
 * Photo changes persist IMMEDIATELY via partial PATCH (main photo and
 * gallery), without waiting for "Save changes": uploading used to only
 * change form state while the badge said "Photo uploaded", so leaving
 * without saving brought the old photo back (Kaung, 2026-12-14). The
 * partial PATCH touches only the photo fields — unsaved name/price/
 * variant edits in the form are not written by it.
 */
export function EditProductForm({
  product,
  formRef,
  onClose,
}: {
  product: ProductWithVariants;
  formRef?: RefObject<ProductFormHandle | null>;
  onClose: () => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();

  /** Refresh the admin list + drop the storefront's cached products. */
  function refreshAfterSave() {
    router.refresh();
    void queryClient.invalidateQueries({ queryKey: ["products"] });
  }

  async function patchProduct(partial: Record<string, unknown>) {
    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(partial),
    });
    const data = (await res.json()) as {
      error?: string;
      imageUrl?: string | null;
      galleryImages?: { url: string }[];
    };
    if (!res.ok) throw new Error(data.error ?? "Could not save the photo");
    refreshAfterSave();
    return data;
  }

  /**
   * Persist a main-photo change and VERIFY the server actually stored
   * the new URL (the PATCH response is the updated product). A 200
   * whose imageUrl is still the old photo must surface as an error —
   * never as a "Photo saved" toast over an unchanged preview
   * (Kaung, 2026-12-14).
   */
  async function handleMainPhotoChange(url: string | null) {
    const updated = await patchProduct({ imageUrl: url });
    if ((updated.imageUrl ?? null) !== url) {
      throw new Error(
        "The photo did not save — the shop still has the previous photo. Please try uploading again.",
      );
    }
  }

  /** Same verification for the gallery list. */
  async function handleGalleryChange(images: { url: string }[]) {
    const updated = await patchProduct({ galleryImages: images });
    const saved = (updated.galleryImages ?? []).map((image) => image.url);
    const wanted = images.map((image) => image.url);
    if (JSON.stringify(saved) !== JSON.stringify(wanted)) {
      throw new Error(
        "The gallery did not save — please try uploading again.",
      );
    }
  }

  async function handleSubmit(values: ProductFormValues): Promise<string> {
    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = (await res.json()) as { error?: string; name?: string };
    if (!res.ok) throw new Error(data.error ?? "Could not save the product");
    return `Saved "${data.name ?? values.name}"`;
  }

  return (
    <ProductFormFields
      formRef={formRef}
      initial={{
        name: product.name,
        description: product.description,
        basePrice: String(product.basePrice),
        category: product.category,
        imageUrl: product.imageUrl,
        // ?? [] guards a stale cached product from before the gallery
        // existed (unstable_cache entry without the field).
        galleryImages: (product.galleryImages ?? []).map((image) => ({
          url: image.url,
        })),
        isSample: product.isSample,
        variants: product.variants,
      }}
      idPrefix={`ep-${product.id}-`}
      submitLabel="Save changes"
      busyLabel="Saving…"
      cancelLabel="Cancel"
      onSubmit={handleSubmit}
      onSubmitted={() => {
        refreshAfterSave();
        onClose();
      }}
      onCancel={onClose}
      onMainPhotoChange={handleMainPhotoChange}
      onGalleryChange={handleGalleryChange}
    />
  );
}
