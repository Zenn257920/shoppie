You are working on "Shoppie" — a real online clothes shop for Myanmar customers.
Repo: Zenn257920/shoppie (branch main). The code lives on my Windows laptop; I run it with npm.
Stack
Next.js 15 (App Router) + TypeScript (strict) + Tailwind CSS v4, npm
Framer Motion (AuthCard login/register sweep only, installed 2026-12-04).
TanStack Table v8 (@tanstack/react-table 8.21.3, installed 2026-12-04) —
one shared src/components/ui/data-table.tsx primitive for Admin Orders /
Products, My orders, Dashboard recent orders (DESIGN.md §16).
Database: Neon Postgres, project "online-shop" (id old-boat-75297700, Singapore, Postgres 18, branch "production", database neondb) + Drizzle ORM via the Neon HTTP driver (@neondatabase/serverless). Do NOT use pg Pool — TCP is blocked in some environments; always use the HTTP driver.
Client state: Redux Toolkit (cartSlice, uiSlice — cart + toast). Server state: TanStack Query (useProducts, useOrders). Never use Redux thunks for fetching.
Auth: Better Auth, email + password. Admin is an is_admin flag on the user table. AuthGate (root layout, 2026-12-04) redirects every guest to /login — the whole shop is login-walled.
Deploy target: Vercel — live at https://shoppie.kaunghtetzanthar.com (deployed 2026-12-04).
Project structure
src/app/ — pages: / (product list), /products/[id], /cart, /checkout, /orders (My orders — signed-in customers only), /login, /register, /admin (dashboard, products, orders)
src/app/api/ — products, products/[id], checkout, upload-proof, orders/mine, admin/orders, admin/orders/[id], admin/products, auth/[...all]
src/db/ — schema.ts (9 tables), index.ts, seed.ts
src/lib/ — auth.ts, auth-client.ts, products.ts, require-admin.ts, constants.ts, utils.ts, types.ts, admin-cache.ts, shop-cache.ts (query caches, added 2026-12-04)
src/store/ — Redux store, cartSlice (localStorage-persisted), uiSlice
src/hooks/ — useProducts, useOrders (TanStack Query)
src/components/shop/ — Header, ProductCard, ShopHome, VariantPicker, Toast, AuthCard, AuthGate; src/components/admin/ — AdminNav
Data model
products: name, description, base_price (Ks, integer), image_url, category, is_sample
variants: product_id, size, color, stock (per variant), price_override (nullable)
orders: status pending → confirmed → delivering → delivered / cancelled; payment_method cod / kbzpay / wavepay; payment_proof_url; delivery_address; total_amount; login required to buy (user_id set from the session; guest checkout and guest track-by-phone removed 2026-12-04)
order_items: order_id, variant_id, quantity, price_each
wallet_transactions: reserved for v2 wallet (minimal for now)
DB columns are snake_case. Money is always integer Ks.
Design — read DESIGN.md first
DESIGN.md (repo root) is the single source of truth for styling. Read it
before styling anything. If it conflicts with anything else, DESIGN.md wins.
Tokens only from the Scoop store (cream #F7F3EC, warm near-black #17140F,
5 gelato pastels, pill buttons, rounded geometric fonts). Never copy Scoop's
layout, sections, copy, product names, prices or photos.
shadcn/ui for standard components (Button, Input, Badge, Select,
Dialog, Card). Theme via CSS variables in src/app/globals.css with the
Scoop values from DESIGN.md §12 — never leave shadcn's zinc defaults or
rounded-md in place. Button is a pill (rounded-full built in, no
shadow, no hover colour change). Add components only when a page needs one:
npx shadcn@latest add <name>.
Fonts: Baloo 2 (headings) + Nunito (body) + Noto Sans Myanmar (Burmese)
via next/font/google in layout.tsx. Geist is removed.
cn() helper lives in src/lib/utils.ts (do not replace that file — it
also holds formatKs / variantPrice). shadcn config: components.json
at repo root (New York style, Neutral base, CSS variables yes).
ProductCard stays custom (pastel 4:5 panel, name left / price right) and
Toast stays custom (2.5s auto-dismiss) — do not replace them with shadcn
Card / Sonner.
Product photos: real photos only (flat-lay/hanger shots, bg removed to
transparent PNG on pastel cards, or cleaned supplier photos). No Google
images, no AI model photos.
Current state (V1, Dec 2026)
Scaffold complete and verified: tsc + lint clean, dev server renders 6 seeded sample products (marked နမူနာ), signed-in COD checkout tested end-to-end (stock decrements, order visible in My orders), Better Auth sign-up tested. Login/register rebuilt 2026-12-04 as one animated AuthCard (video-style split card, Framer Motion 15; no social login; no Forgot Password link — shoppie has no /forgot-password route). Refactor 2026-12-04 (30c6e21): AuthGate login wall, query staleTime + cache helpers, drizzle migration 0001 (variants.stock >= 0 CHECK — applied to Neon 2026-12-04 and verified enforced). Guest browsing (2026-12-04): the storefront (/) and product detail are public — the login wall now covers only cart/checkout/orders/admin, and sign-in returns to the page via ?next=. Variant photos (2026-12-04): variants.image_url exists in schema + migration drizzle/0002 (NOT applied to production — run `npm run db:push` from the laptop before deploying this code); product detail shows the picked variant's photo with a နမူနာ ပုံ badge on fallback. Delivery/payment info (2026-12-04): DeliveryInfo + PrepaidPaymentExplainer on cart/checkout (Burmese; undecided values shown as မသတ်မှတ်ရသေးပါ, never guessed — verification time + refund rule confirmed 2026-12-05: proof verified within 1 hour, full refund if undeliverable). Admin cancel restores stock (src/lib/order-stock.ts, 2026-12-04). Tables use TanStack Table v8 via one shared data-table.tsx.
Known TODOs: delivery fee DECIDED 2026-12-04 (5,000 Ks/order, Yangon city 33 townships 2 days, 8 other major cities 1 week — src/lib/delivery-zones.ts, migration drizzle/0003 adds orders.delivery_zone; apply it before deploying); uploads: product photos go to the PUBLIC Vercel Blob store (env BLOB_READ_WRITE_TOKEN, auto-set by Vercel when the Blob store is linked — see src/lib/blob-storage.ts) and fall back to public/uploads locally when Blob is not configured; payment proofs are PRIVATE (Fix 1, 2026-12-05 — src/lib/proof-storage.ts, proofs table + migration 0004, private Blob store via PROOF_BLOB_READ_WRITE_TOKEN in production / .data/proofs locally, upload returns a proofId, viewing is owner/admin-only via GET /api/proofs/[id]; legacy public proof URLs are migrated per docs/proof-migration-plan.md); admin product add/edit/delete forms done (2026-12-04, incl. variant order guards); trustedOrigins covers localhost:3000 + https://shoppie.kaunghtetzanthar.com (live domain, added 2026-12-04); password-reset email is configured (Fix 3, 2026-12-05 — Gmail SMTP via src/lib/mail.ts, /forgot-password + /reset-password pages, link valid 1 hour single-use; needs GMAIL_USER + GMAIL_APP_PASSWORD in Vercel env); checkout stock check is guarded by the atomic Neon batch + the variants.stock >= 0 CHECK — simultaneous checkouts can't oversell (verified 2026-12-04).
How to work with me
I am Kaung, a frontend developer in Myanmar learning fullstack. Explain what you change and why, briefly, in Burmese when I ask in Burmese. Teach step by step with small code examples.
When styling, follow DESIGN.md; when adding a UI component, prefer
shadcn/ui and restyle it with the theme — never leave shadcn defaults.
Work in small focused steps; do not rewrite whole files unless I ask.
Never put secrets (DATABASE_URL, BETTER_AUTH_SECRET, passwords) in code, chat, or git. .env.local is gitignored; .env.example holds placeholders only.
Use npm (not pnpm). Run npx tsc --noEmit and npm run dev to verify; report what you verified.
Do not push to GitHub or deploy without my explicit go-ahead.
V2 (later, not now): Telegram bot login + MMK wallet top-up, push notifications.
