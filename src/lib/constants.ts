// Shop-wide constants. Change the shop name / fees here, not in pages.

export const SHOP_NAME = "Shoppie";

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

// TODO(delivery-fee): v1 charges no delivery fee — delivery is included in
// the price for now. Decide later: free delivery, a flat fee, or a
// per-township fee. When decided, use this constant in the checkout API
// and show it on the cart + checkout pages.
export const DELIVERY_FEE_KYATS = 0;

// Payment proof uploads (v1): images only, max 5 MB. Storage is
// Vercel Blob when configured (src/lib/blob-storage.ts), otherwise local
// files under public/uploads (dev fallback only).
export const MAX_PROOF_FILE_MB = 5;
export const PROOF_ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
