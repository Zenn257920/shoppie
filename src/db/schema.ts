import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// ---------------------------------------------------------------------------
// Better Auth tables (standard better-auth + drizzle-adapter shape).
// Table names must stay exactly `user`, `session`, `account`, `verification`.
// ---------------------------------------------------------------------------

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
  // Shop extensions
  phone: text("phone").unique(),
  // Admin flag. Server routes must check this DB row (see
  // src/lib/require-admin.ts) — never trust a client-sent value.
  // NOTE: the property name MUST be `is_admin` (snake_case), not camelCase
  // `isAdmin`: Better Auth's additionalFields key is `is_admin` (see
  // src/lib/auth.ts) and its drizzle-adapter schema check looks the field
  // up by that name. With `isAdmin` here every authed route 500s
  // ("Missing columns: user.is_admin") — found in Smart Ride 2026-11-23.
  is_admin: boolean("is_admin").notNull().default(false),
  // Staff flag (2026-12-19): staff may verify payment proofs and
  // update order/delivery status only — never products, prices,
  // promos, users or reviews. Enforced server-side in
  // src/lib/require-admin.ts. Same snake_case rule as is_admin.
  is_staff: boolean("is_staff").notNull().default(false),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull(),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password").notNull(),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at"),
  updatedAt: timestamp("updated_at"),
});

// ---------------------------------------------------------------------------
// Shop tables. All use uuid PKs, snake_case columns.
// The Better Auth `user` table above IS the users table (phone + is_admin):
// there is no separate `users` table. Guest checkout needs no account —
// the customer's name/phone/address live on the order itself.
// ---------------------------------------------------------------------------

export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  // Base price in Ks. A variant may override it (price_override).
  basePrice: integer("base_price").notNull(),
  imageUrl: text("image_url"),
  category: text("category").notNull().default("general"),
  // True for the seeded demo rows — the UI shows a "နမူနာ" badge so real
  // products can replace them later.
  isSample: boolean("is_sample").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const variants = pgTable("variants", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  size: text("size").notNull(),
  color: text("color").notNull(),
  // Stock is tracked per variant (one size+color = one stock count).
  stock: integer("stock").notNull().default(0),
  // Null = use the product's base_price.
  priceOverride: integer("price_override"),
  // Photo for this size+color, when it has its own (DESIGN.md §9/§17).
  // Null = fall back to the product's image_url (and the UI marks it
  // as a sample photo while a colour is picked).
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [check("variants_stock_nonnegative", sql`${table.stock} >= 0`)]);

/**
 * Extra product photos for the detail-page gallery (batch 2,
 * 2026-12-14). `products.image_url` stays the card / main photo;
 * these rows are additional detail-page images shown as thumbnails
 * in sort_order. Real photos only (DESIGN.md §9) — rows are created
 * only from admin uploads, never seeded.
 */
export const productImages = pgTable("product_images", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/**
 * Payment proofs (KBZPay / WavePay screenshots) — PRIVATE (Fix 1,
 * 2026-12-05). One row per upload. The file itself lives in private
 * storage only (src/lib/proof-storage.ts — a private Vercel Blob
 * store in production, a non-public local dir in dev/test); the row
 * holds only the storage key, never a public URL.
 *
 * `orderId` is set when the proof is attached to an order at
 * checkout. It is UNIQUE, so one proof can back at most one order —
 * the DB-level single-use guard: two concurrent checkouts claiming
 * the same proof race on `order_id IS NULL`, and only one wins.
 * NULL = uploaded but not yet attached to any order.
 */
export const proofs = pgTable(
  "proofs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // Set when the proof is attached to an order at checkout. UNIQUE
    // so a proof can back at most one order — the DB-level single-use
    // guard. Plain uuid, NO foreign key to orders BY DESIGN: the
    // claim (UPDATE … SET order_id = <new order id>) runs BEFORE the
    // order row exists, so an FK would reject every claim. A dangling
    // order_id (order deleted, or a crash between claim and insert)
    // only ever makes the proof stay "used", never reusable — the
    // safe direction. See src/lib/proofs.ts.
    orderId: uuid("order_id"),
    // Blob pathname (private store) or relative path in the local
    // private dir — never a public URL, never a client filename.
    storageKey: text("storage_key").notNull(),
    // SHA-256 hex of the uploaded image bytes (2026-12-19), computed
    // server-side at upload for duplicate-slip detection: the exact
    // same screenshot attached to another account's order is
    // rejected; the same account reusing it flags the order for
    // admin/staff (orders.proof_duplicate_warning). Null for proofs
    // uploaded before this column existed — those are not checked.
    fileHash: text("file_hash"),
    contentType: text("content_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    unique("proofs_order_id_unique").on(table.orderId),
    index("proofs_file_hash_idx").on(table.fileHash),
  ],
);

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  // Null = guest checkout (customer details are on the order itself).
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  deliveryAddress: text("delivery_address").notNull(),
  // Delivery zone id from src/lib/delivery-zones.ts (e.g.
  // "yangon-hlaing"). Null for orders placed before zones existed
  // (v1, when the fee was undecided).
  deliveryZone: text("delivery_zone"),
  // pending -> confirmed -> delivering -> delivered, or cancelled.
  status: text("status").notNull().default("pending"),
  // cod | kbzpay | wavepay
  paymentMethod: text("payment_method").notNull(),
  // URL of the uploaded payment proof (KBZPay/WavePay only, v1).
  // LEGACY: public Blob / local-upload URLs from before proofs went
  // private (Fix 1, 2026-12-05). New orders leave this NULL and use
  // paymentProofId instead; see docs/proof-migration-plan.md for
  // moving the old rows to private storage. Never write a new public
  // URL here.
  paymentProofUrl: text("payment_proof_url"),
  // The private proof backing this order (proofs table). Null for COD
  // orders and for legacy orders whose proof still lives at
  // paymentProofUrl above. Plain uuid, no FK: proofs and orders
  // reference each other, and a two-way FK makes TypeScript's table
  // inference circular (TS7022) — the proof → order link is the one
  // enforced by the DB (proofs.order_id, UNIQUE). The app always
  // verifies the proof row exists before using this id.
  paymentProofId: uuid("payment_proof_id"),
  // True when this order's payment proof is byte-identical to a
  // proof the SAME account already used on an earlier order
  // (2026-12-19 duplicate-slip check). The order is still placed —
  // admin/staff see a warning in Admin → Orders and verify by eye.
  // A proof identical to ANOTHER account's order is rejected at
  // upload/checkout instead, so it never reaches an order.
  proofDuplicateWarning: boolean("proof_duplicate_warning")
    .notNull()
    .default(false),
  // Total in Ks, snapshotted at checkout (price + delivery fee).
  totalAmount: integer("total_amount").notNull(),
  // Promo code applied at checkout (batch 2, 2026-12-14), snapshotted
  // as the code text so order history survives the code being deleted.
  // Null = no promo. discount_amount is the Ks taken off the items
  // subtotal (delivery fee is never discounted); total_amount above
  // already includes it: subtotal - discount + fee.
  promoCode: text("promo_code"),
  discountAmount: integer("discount_amount").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/**
 * Promo codes (batch 2, 2026-12-14). Kaung creates codes himself in
 * the admin — none are seeded. The discount applies to the items
 * subtotal only, never the delivery fee, and never exceeds the
 * subtotal. Checkout validates server-side (active, expiry, usage
 * limit, minimum order) and claims a usage slot with a conditional
 * UPDATE so concurrent checkouts cannot exceed usage_limit.
 * discount_type: "percent" (1-100) | "fixed" (Ks). Money is integer Ks.
 */
export const promoCodes = pgTable(
  "promo_codes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Stored uppercase; lookups normalise the typed code the same way.
    code: text("code").notNull().unique(),
    discountType: text("discount_type").notNull(),
    discountValue: integer("discount_value").notNull(),
    // Minimum items subtotal (Ks) for the code to apply. Null = none.
    minOrderAmount: integer("min_order_amount"),
    active: boolean("active").notNull().default(true),
    expiresAt: timestamp("expires_at"),
    // Max successful orders with this code. Null = unlimited.
    usageLimit: integer("usage_limit"),
    usedCount: integer("used_count").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    check("promo_codes_discount_value_positive", sql`${table.discountValue} > 0`),
    check("promo_codes_used_count_nonnegative", sql`${table.usedCount} >= 0`),
  ],
);

export const orderItems = pgTable("order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  variantId: uuid("variant_id").references(() => variants.id, {
    onDelete: "set null",
  }),
  // Nullable because the FK is ON DELETE SET NULL: deleting a variant
  // (allowed once every referencing order is delivered or cancelled)
  // clears the link, and the snapshot below keeps the order history.
  // Snapshotted at checkout so later product edits don't rewrite history.
  productName: text("product_name").notNull(),
  size: text("size").notNull(),
  color: text("color").notNull(),
  quantity: integer("quantity").notNull(),
  priceEach: integer("price_each").notNull(),
});

export const walletTransactions = pgTable("wallet_transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  // topup | payment | refund (v2 wallet — v1 only writes rows, no wallet UI).
  type: text("type").notNull(),
  // Signed amount in Ks: topup +, payment -, refund +.
  amount: integer("amount").notNull(),
  description: text("description").notNull(),
  referenceId: text("reference_id"),
  status: text("status").notNull().default("completed"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/**
 * Product reviews (batch 3, 2026-12-14). Real reviews only — never
 * seeded or invented (DESIGN.md §10). One review per customer per
 * product (UNIQUE product_id + user_id); editing it resets the
 * status to "pending" so every change is moderated again before it
 * shows. Only "approved" reviews are public. The "Verified buyer"
 * badge is computed at read time from delivered orders
 * (src/lib/reviews.ts), never stored, so it can't be faked or go
 * stale. rating is 1-5 stars; text may be empty (stars-only review).
 */
export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    text: text("text").notNull().default(""),
    // pending -> approved | rejected (admin moderation).
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    check("reviews_rating_range", sql`${table.rating} >= 1 AND ${table.rating} <= 5`),
    check(
      "reviews_status_valid",
      sql`${table.status} IN ('pending', 'approved', 'rejected')`,
    ),
    unique("reviews_product_user_unique").on(table.productId, table.userId),
  ],
);
