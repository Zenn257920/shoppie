# Shoppie — Online Clothes Shop (V1)

A real online shop: browse clothes, add to cart, check out with Cash on
Delivery, KBZPay or WavePay (payment proof upload), track the order by
phone. Admin area for products, stock, orders and sales.

## Tech stack

- **Next.js 15** (App Router) + **TypeScript** + **Tailwind CSS v4**
- **Neon Postgres** (project `online-shop`) + **Drizzle ORM**
  (Neon HTTP driver — `pg` Pool TCP is blocked from this VM)
- **Client state:** Redux Toolkit (cart + toast)
- **Server state:** TanStack Query (products / orders fetching)
- **Auth:** Better Auth (email + password; admin = `is_admin` flag)
- **Deploy:** Vercel + GitHub

## Run it

```bash
npm install
cp .env.example .env.local   # then fill in the real DATABASE_URL etc.
npm run db:push              # create the tables in Neon (laptop)
# On this VM, drizzle-kit push cannot connect (TCP blocked) — use instead:
npm run db:apply             # apply ./drizzle/*.sql via the Neon HTTP driver
npm run db:seed              # 6 sample products (marked နမူနာ)
npm run dev                  # http://localhost:3000
```

`.env.local` is gitignored — never commit it, never paste its values in chat.

## Structure

```
src/app/            pages: home, products/[id], cart, checkout, orders (track),
                    login, register, admin/*, api/*
src/app/api/        products, checkout, upload-proof, orders/track,
                    admin/orders, admin/products, auth/[...all]
src/components/     shop/ (Header, ProductCard, VariantPicker, Toast…)
                    admin/ (AdminNav)
src/db/             schema.ts (9 tables), index.ts (Neon HTTP driver), seed.ts
src/lib/            auth.ts, auth-client.ts, products.ts, require-admin.ts,
                    constants.ts (fees, statuses), utils.ts, types.ts
src/store/          Redux store + cartSlice + uiSlice + Providers
src/hooks/          useProducts, useOrders (TanStack Query)
```

## Tables

Better Auth: `user` (phone + `is_admin`), `session`, `account`,
`verification`. Shop: `products`, `variants` (size/color, per-variant
stock), `orders` (status pending/confirmed/delivering/delivered/cancelled,
payment cod/kbzpay/wavepay, proof URL, delivery address),
`order_items` (price snapshots), `wallet_transactions` (v2 wallet — v1
only defines the table).

## V1 scope — and what is NOT in v1

- ✅ Guest checkout (name + phone + address, no login needed)
- ✅ COD + KBZPay/WavePay with proof upload (files land in
  `public/uploads` in dev)
- ✅ Order tracking by phone, admin order status changes
- ❌ Telegram bot login + MMK wallet (v2)
- ❌ Delivery-fee calculation — `DELIVERY_FEE_KYATS = 0` for now, see
  `src/lib/constants.ts` TODO
- ❌ Production file storage — proof uploads must move to S3/R2 before
  launch, see `src/app/api/upload-proof/route.ts` TODO
- ❌ Password-reset mail — no sender configured yet, see
  `src/lib/auth.ts` TODO
- ❌ Admin add/edit product forms — list first, forms next, see
  `src/app/admin/products/page.tsx` TODO
```

## Scripts

- `npm run dev` / `build` / `start` / `lint`
- `npm run db:push` — apply `src/db/schema.ts` to Neon (drizzle-kit)
- `npm run db:seed` — seed the 6 sample products
- `npm run db:studio` — Drizzle Studio
