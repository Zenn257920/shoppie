import { z } from "zod";

/**
 * Shared Zod validation for the customer auth forms (login / register).
 * Same pattern as src/lib/product-schema.ts: one schema shared by the
 * client form and (where one exists) the API route, so the two can never
 * drift apart. Better Auth's own routes keep their own validation —
 * these schemas only guard what the user types into the forms.
 *
 * - myanmarPhoneSchema: Myanmar mobile — 09 followed by 7–9 digits.
 *   Spaces and dashes are stripped first, so "09-123 456 789" counts —
 *   the placeholder in the forms is "09-...". The stripped (normalized)
 *   number is what gets stored / looked up, so checkout and order
 *   tracking always agree with each other.
 * - loginSchema: email + non-empty password. No minimum length here —
 *   a user whose password was set when the minimum was 6 must still be
 *   able to log in.
 * - registerSchema: name, email, password, optional phone.
 *
 * NOTE: Better Auth itself is configured with minPasswordLength: 6
 * (src/lib/auth.ts). The register form asks for 8 — stricter than the
 * server, on purpose (new accounts get the stronger rule; the server
 * still accepts 6+). If the two should match exactly, change
 * minPasswordLength in auth.ts to 8 instead of loosening this schema.
 */

/** 09 + 7–9 digits, after stripping spaces and dashes. */
export const myanmarPhoneSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s-]/g, ""))
  .pipe(
    z
      .string()
      .regex(
        /^09\d{7,9}$/,
        "Enter a valid Myanmar phone number, e.g. 09123456789",
      ),
  );

const emailSchema = z
  .string()
  .trim()
  .pipe(z.email("Enter a valid email address"));

const nameSchema = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(100, "Name must be 100 characters or fewer");

/** Empty string counts as "no phone" — the field is optional. */
const optionalPhoneSchema = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === "" ? undefined : value,
  myanmarPhoneSchema.optional(),
);

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: optionalPhoneSchema,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be 128 characters or fewer"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
