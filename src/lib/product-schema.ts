import { z } from "zod";

/**
 * Shared Zod validation for admin product forms + API routes — one source
 * of truth so the client form and the server can never drift apart.
 *
 * - productFormSchema: the full form (POST /api/admin/products + the
 *   client form). Every field is required except description (defaults
 *   to "") and imageUrl (null when no photo).
 * - productPatchSchema: the partial form (PATCH /api/admin/products/[id]).
 *   Same field rules, but every field is optional — only the fields
 *   present in the body are validated and updated. The variant
 *   id-membership checks and the order guards still live in the PATCH
 *   route (they need the DB, so Zod can't do them).
 *
 * One deliberate change from the old manual validation: an empty category
 * used to silently fall back to "general". It now fails validation
 * ("Category is required") — the admin picks a real category instead.
 */

const nameSchema = z
  .string()
  .trim()
  .min(1, "Product name is required")
  .max(120, "Product name must be 120 characters or fewer");

const descriptionSchema = z.string().trim();

const basePriceSchema = z
  .number()
  .int("Base price must be a positive whole number of Ks")
  .positive("Base price must be a positive whole number of Ks");

const categorySchema = z
  .string()
  .trim()
  .min(1, "Category is required");

/** Accepts a URL string, "" or null — always parses to a URL or null. */
const imageUrlSchema = z
  .string()
  .nullable()
  .optional()
  .transform((value) => {
    const trimmed = typeof value === "string" ? value.trim() : "";
    return trimmed === "" ? null : trimmed;
  });

const stockSchema = z
  .number()
  .int("Stock must be a whole number (0 or more)")
  .min(0, "Stock must be a whole number (0 or more)");

const priceOverrideSchema = z
  .number()
  .int("Price override must be a positive whole number of Ks")
  .positive("Price override must be a positive whole number of Ks")
  .nullish();

export const productVariantSchema = z.object({
  /** DB id of an existing variant (edit mode). New rows have no id. */
  id: z.string().min(1).nullish(),
  size: z.string().trim().min(1, "Variant size is required"),
  color: z.string().trim().min(1, "Variant color is required"),
  stock: stockSchema,
  priceOverride: priceOverrideSchema,
  /** Per-variant photo (admin upload). Null / "" = fall back to the
   * product photo (storefront shows the နမူနာ badge then, §17). */
  imageUrl: imageUrlSchema,
});

/**
 * Extra gallery photos (product_images). Order in the array is the
 * display order — the API stores it as sort_order = index. Capped at
 * 10 so the detail-page thumbnail row stays usable.
 */
export const galleryImagesSchema = z
  .array(
    z.object({
      url: z.string().trim().min(1, "Gallery photo URL is required"),
    }),
  )
  .max(10, "A product can have at most 10 gallery photos");

export const productFormSchema = z.object({
  name: nameSchema,
  description: descriptionSchema.default(""),
  basePrice: basePriceSchema,
  category: categorySchema,
  imageUrl: imageUrlSchema,
  /** Sample listing — shows the နမူနာ badge on the shop card + detail
   * page. Real products leave it off (defaults to false). */
  isSample: z.boolean().optional().default(false),
  variants: z
    .array(productVariantSchema)
    .min(1, "Add at least one variant (size + color)"),
  /** Extra gallery photos beyond the main photo (default: none). */
  galleryImages: galleryImagesSchema.default([]),
});

export const productPatchSchema = z.object({
  name: nameSchema.optional(),
  description: descriptionSchema.optional(),
  basePrice: basePriceSchema.optional(),
  category: categorySchema.optional(),
  imageUrl: imageUrlSchema.optional(),
  isSample: z.boolean().optional(),
  variants: z
    .array(productVariantSchema)
    .min(1, "Add at least one variant (size + color)")
    .optional(),
  /** When present, replaces the whole gallery; absent = leave it
   * unchanged (same present/absent rule as every other field here). */
  galleryImages: galleryImagesSchema.optional(),
});

export type ProductVariantInput = z.infer<typeof productVariantSchema>;
export type ProductFormInput = z.infer<typeof productFormSchema>;
export type ProductPatchInput = z.infer<typeof productPatchSchema>;
