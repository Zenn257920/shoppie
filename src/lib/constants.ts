// Shop-wide constants. Change the shop name / fees here, not in pages.

export const SHOP_NAME = "Shoppie";

// Canonical site origin — metadataBase, sitemap/robots and email
// links all build from this, never a hardcoded copy.
export const SHOP_URL = "https://shoppie.kaunghtetzanthar.com";

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "delivering",
  "delivered",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  delivering: "Delivering",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const PAYMENT_METHODS = ["cod", "kbzpay", "wavepay"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const AVAILABLE_PAYMENT_METHODS: readonly PaymentMethod[] = PAYMENT_METHODS;
export const WALLET_PAYMENT_RECIPIENT = "Kaung Htet Zan Thar";
export const WALLET_PAYMENT_PHONE = "09666500045";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cod: "Cash on Delivery",
  kbzpay: "KBZPay",
  wavepay: "WavePay",
};

// KBZPay / WavePay need a payment proof screenshot; COD does not.
export const PAYMENT_PROOF_REQUIRED: PaymentMethod[] = ["kbzpay", "wavepay"];

// Payment proof uploads: images only, max 5 MB. Storage is PRIVATE
// only (src/lib/proof-storage.ts) — a private Vercel Blob store in
// production, a non-public local dir in dev/test. A proof that cannot
// be stored privately is rejected, never put in public/uploads.
// Product photos keep their own public storage (blob-storage.ts).
export const MAX_PROOF_FILE_MB = 5;
export const PROOF_ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
