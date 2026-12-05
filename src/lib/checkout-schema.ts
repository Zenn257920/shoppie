import { z } from "zod";
import { myanmarPhoneSchema } from "@/lib/auth-schema";
import { isDeliverableZone } from "@/lib/delivery-zones";

/**
 * Shared Zod validation for the customer checkout form.
 * Same pattern as src/lib/product-schema.ts and src/lib/auth-schema.ts.
 *
 * - checkoutSchema: the customer details of a checkout. Field names are
 *   the form's names; the API route maps its body (customerName /
 *   customerPhone / paymentProofId) onto them before parsing. The proof
 *   refine mirrors src/lib/constants.ts: KBZPay / WavePay need a payment
 *   proof screenshot, COD does not. The proof is a proofId (uuid) from
 *   /api/upload-proof — never a URL. The cart items themselves are
 *   validated in the route (the stock checks live there).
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
    /** Zone id from src/lib/delivery-zones.ts. The API validates it
     * against the same config, so a forged or unlisted zone is
     * rejected server-side too — never trust the frontend total. */
    deliveryZone: z.string().trim().min(1, "Choose a delivery area"),
    paymentMethod: z.enum(["cod", "kbzpay", "wavepay"], {
      error: "Choose a payment method",
    }),
    /** The uploaded proof's id (uuid) from /api/upload-proof — the
     * server verifies it belongs to the buyer and is still unused.
     * On the client, null until the screenshot is uploaded (the
     * upload happens before submit, so the real id is validated). */
    proofId: z.string().uuid().nullish(),
  })
  .refine((values) => isDeliverableZone(values.deliveryZone), {
    message: "ဤဒေသသို့ လောလောဆယ် မပို့ဆောင်နိုင်သေးပါ",
    path: ["deliveryZone"],
  })
  .refine(
    (values) =>
      values.paymentMethod === "cod" ||
      (typeof values.proofId === "string" && values.proofId.trim() !== ""),
    {
      message: "Payment proof is required for KBZPay / WavePay",
      path: ["proofId"],
    },
  );

export type CheckoutInput = z.infer<typeof checkoutSchema>;
