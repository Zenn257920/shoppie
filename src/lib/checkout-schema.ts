import { z } from "zod";
import { myanmarPhoneSchema } from "@/lib/auth-schema";

/**
 * Shared Zod validation for the customer checkout + order-tracking forms.
 * Same pattern as src/lib/product-schema.ts and src/lib/auth-schema.ts.
 *
 * - checkoutSchema: the customer details of a checkout. Field names are
 *   the form's names; the API route maps its body (customerName /
 *   customerPhone / paymentProofUrl) onto them before parsing. The proof
 *   refine mirrors src/lib/constants.ts: KBZPay / WavePay need a payment
 *   proof screenshot, COD does not. The cart items themselves are
 *   validated in the route (the stock checks live there).
 * - trackSchema: the phone for guest order tracking — the same Myanmar
 *   format as checkout, so a number stored at checkout is always
 *   findable here.
 */

const customerNameSchema = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(100, "Name must be 100 characters or fewer");

const deliveryAddressSchema = z
  .string()
  .trim()
  .min(10, "Delivery address must be at least 10 characters");

export const checkoutSchema = z
  .object({
    name: customerNameSchema,
    phone: myanmarPhoneSchema,
    deliveryAddress: deliveryAddressSchema,
    paymentMethod: z.enum(["cod", "kbzpay", "wavepay"], {
      error: "Choose a payment method",
    }),
    /** The uploaded proof URL on the server; on the client, the chosen
     * file's name is passed as a presence marker (the real URL only
     * exists after the upload). */
    proofUrl: z.string().trim().nullish(),
  })
  .refine(
    (values) =>
      values.paymentMethod === "cod" ||
      (typeof values.proofUrl === "string" && values.proofUrl.trim() !== ""),
    {
      message: "Payment proof is required for KBZPay / WavePay",
      path: ["proofUrl"],
    },
  );

export const trackSchema = z.object({
  phone: myanmarPhoneSchema,
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type TrackInput = z.infer<typeof trackSchema>;
