import { z } from "zod";

/**
 * Shared Zod validation for admin promo codes — one source of truth
 * for the admin form and the API routes (same pattern as
 * src/lib/product-schema.ts). Messages are English: admin only.
 *
 * - promoCodeCreateSchema: POST /api/admin/promo-codes. The code is
 *   trimmed and uppercased here, matching how it is stored and how
 *   checkout normalises what the customer types (src/lib/promo.ts).
 * - promoCodePatchSchema: PATCH /api/admin/promo-codes/[id]. Every
 *   field optional; the code itself is NOT in the schema — codes are
 *   immutable once created (orders snapshot the code text), so a
 *   `code` key in the body is stripped and ignored. Null clears
 *   minOrderAmount / usageLimit / expiresAt; absent leaves them.
 *
 * The percent ≤ 100 rule is refined here when both fields are
 * present; a patch that changes only one of them is checked against
 * the stored row in the PATCH route.
 */

const codeSchema = z
  .string()
  .trim()
  .min(3, "Code must be at least 3 characters")
  .max(32, "Code must be 32 characters or fewer")
  .regex(
    /^[A-Za-z0-9_-]+$/,
    "Code can only contain letters, numbers, - and _",
  )
  .transform((value) => value.toUpperCase());

const discountTypeSchema = z.enum(["percent", "fixed"], {
  error: "Choose a discount type",
});

const discountValueSchema = z
  .number()
  .int("Discount value must be a whole number")
  .positive("Discount value must be greater than 0");

const minOrderAmountSchema = z
  .number()
  .int("Minimum order must be a whole number of Ks")
  .positive("Minimum order must be greater than 0")
  .nullish();

const usageLimitSchema = z
  .number()
  .int("Usage limit must be a whole number")
  .positive("Usage limit must be greater than 0")
  .nullish();

/** ISO datetime (the admin form sends Date.toISOString()); null = never expires. */
const expiresAtSchema = z
  .iso.datetime({ offset: true, error: "Expiry must be a valid date and time" })
  .nullish();

function percentWithin100(data: {
  discountType?: "percent" | "fixed";
  discountValue?: number;
}): boolean {
  return (
    data.discountType !== "percent" ||
    data.discountValue === undefined ||
    data.discountValue <= 100
  );
}

const percentRefine = {
  message: "Percent discount cannot be more than 100",
  path: ["discountValue"],
};

export const promoCodeCreateSchema = z
  .object({
    code: codeSchema,
    discountType: discountTypeSchema,
    discountValue: discountValueSchema,
    minOrderAmount: minOrderAmountSchema,
    usageLimit: usageLimitSchema,
    expiresAt: expiresAtSchema,
    active: z.boolean().optional().default(true),
  })
  .refine(percentWithin100, percentRefine);

export const promoCodePatchSchema = z
  .object({
    discountType: discountTypeSchema.optional(),
    discountValue: discountValueSchema.optional(),
    minOrderAmount: minOrderAmountSchema,
    usageLimit: usageLimitSchema,
    expiresAt: expiresAtSchema,
    active: z.boolean().optional(),
  })
  .refine(percentWithin100, percentRefine);

export type PromoCodeCreateInput = z.infer<typeof promoCodeCreateSchema>;
export type PromoCodePatchInput = z.infer<typeof promoCodePatchSchema>;
