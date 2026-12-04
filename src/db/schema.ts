import {
  boolean,
  check,
  integer,
  pgTable,
  text,
  timestamp,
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
  paymentProofUrl: text("payment_proof_url"),
  // Total in Ks, snapshotted at checkout (price + delivery fee).
  totalAmount: integer("total_amount").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  variantId: uuid("variant_id")
    .notNull()
    .references(() => variants.id),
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
