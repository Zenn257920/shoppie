import { z } from "zod";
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
 * - All messages are Burmese — these are shown to Myanmar customers
 *   under the checkout fields (and as the API's first error). The phone
 *   rule is the same as myanmarPhoneSchema in auth-schema.ts (09 + 7–9
 *   digits, spaces/dashes stripped); it is repeated here only so the
 *   checkout message can be Burmese without changing the register
 *   form's shared message. Keep the two rules in sync.
 */

const customerNameSchema = z
  .string()
  .trim()
  .min(1, "အမည် ဖြည့်ပေးပါ")
  .max(100, "အမည်သည် စာလုံး ၁၀၀ ထက် မများရပါ");

const customerPhoneSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s-]/g, ""))
  .pipe(
    z
      .string()
      .regex(
        /^09\d{7,9}$/,
        "မှန်ကန်သော မြန်မာဖုန်းနံပါတ် ဖြည့်ပေးပါ (ဥပမာ 09123456789)",
      ),
  );

const deliveryAddressSchema = z
  .string()
  .trim()
  .min(
    10,
    "ပို့ဆောင်ရမည့် လိပ်စာကို အပြည့်အစုံ ဖြည့်ပေးပါ (အနည်းဆုံး စာလုံး ၁၀ လုံး)",
  );

export const checkoutSchema = z
  .object({
    name: customerNameSchema,
    phone: customerPhoneSchema,
    deliveryAddress: deliveryAddressSchema,
    /** Zone id from src/lib/delivery-zones.ts. The API validates it
     * against the same config, so a forged or unlisted zone is
     * rejected server-side too — never trust the frontend total. */
    deliveryZone: z.string().trim().min(1, "ပို့မည့်ဒေသကို ရွေးပေးပါ"),
    paymentMethod: z.enum(["cod", "kbzpay", "wavepay"], {
      error: "ငွေပေးချေမည့် နည်းလမ်းကို ရွေးပေးပါ",
    }),
    /** The uploaded proof's id (uuid) from /api/upload-proof — the
     * server verifies it belongs to the buyer and is still unused.
     * On the client, null until the screenshot is uploaded (the
     * upload happens before submit, so the real id is validated). */
    proofId: z
      .string()
      .uuid({
        error: "ငွေလွှဲပြေစာ မမှန်ပါ။ screenshot ကို ထပ်တင်ပေးပါ",
      })
      .nullish(),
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
      message:
        "KBZPay / WavePay ဖြင့် ပေးချေပါက ငွေလွှဲပြေစာ (screenshot) တင်ပေးပါ",
      path: ["proofId"],
    },
  );

export type CheckoutInput = z.infer<typeof checkoutSchema>;
