"use client";

import { useRouter } from "next/navigation";
import { ProductFormFields, type ProductFormValues } from "./ProductFormFields";

/**
 * Admin add-product form — a thin wrapper around the shared
 * ProductFormFields (fields + validation + photo upload live there).
 * Posts to POST /api/admin/products, then refreshes the list.
 * Styled per DESIGN.md §7: white card with rounded-[20px] corners on the
 * cream page, shadcn Button / Input / Badge, pill buttons, headings in
 * font-display.
 */
export function AddProductForm() {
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
    <section className="mb-6 rounded-[20px] border border-ink/10 bg-white p-4 sm:p-6">
      <h2 className="font-display text-xl font-extrabold tracking-[-0.02em]">
        Add a product
      </h2>
      {/* <p className="mt-1 text-sm text-muted-foreground">
        The photo should be a transparent PNG on a plain background (see
        DESIGN.md §9) — it shows on the pastel product card.
      </p> */}

      <ProductFormFields
        initial={{}}
        idPrefix="ap-"
        submitLabel="Add product"
        busyLabel="Adding…"
        resetOnSuccess
        onSubmit={handleSubmit}
        onSubmitted={() => router.refresh()}
      />
    </section>
  );
}
