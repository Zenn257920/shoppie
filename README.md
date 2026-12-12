# Shoppie — Online Clothes Shop

A production e-commerce web app for buying clothes online in Myanmar, with
cash-on-delivery and local mobile payments, private payment-proof
verification, and a complete admin panel for running the shop.

**Live:** [shoppie.kaunghtetzanthar.com](https://shoppie.kaunghtetzanthar.com)

## Features

### For customers

- Browse, search, and filter products by category (Men / Women / Unisex / Kids)
- Product detail pages with per-variant stock (size × colour) and variant photos
- Cart and checkout with **Cash on Delivery**, **KBZPay**, or **WavePay**
- Payment-proof upload for prepaid orders, stored privately and visible only
  to the order owner and the admin
- Order tracking: pending → confirmed → delivering → delivered / cancelled
- Guest browsing; an account is required only to check out
- Flat **5,000 Ks** delivery fee per order, covering 33 Yangon townships
  (delivery within 2 days) and 8 other cities (within 1 week)
- Forgot-password flow with a time-limited email reset link

### For the admin

- Product, variant, and stock management with image upload
- Order management with status updates and stock restoration on cancellation
- Payment-proof verification
- Sales summary dashboard

## Tech Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router) + TypeScript |
| Client state | Redux Toolkit |
| Server state | TanStack Query |
| Database | Neon Postgres + Drizzle ORM |
| Authentication | Better Auth (email + password) |
| Styling | Tailwind CSS, shadcn/ui |
| File storage | Vercel Blob (public product images, private payment proofs) |
| Hosting | Vercel |

## Getting Started

```bash
npm install
cp .env.example .env.local   # fill in the values below
npm run db:push              # create the tables
npm run db:seed              # seed sample products
npm run dev                  # http://localhost:3000
```

### Environment variables

| Name | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon Postgres connection string |
| `BETTER_AUTH_SECRET` | Session signing secret |
| `BETTER_AUTH_URL` | Canonical app URL |
| `BLOB_READ_WRITE_TOKEN` | Public product-image uploads |
| `PROOF_BLOB_READ_WRITE_TOKEN` | Private payment-proof uploads |
| `GMAIL_USER` / `GMAIL_APP_PASSWORD` | Password-reset email (Gmail SMTP) |

Never commit real values — `.env.local` is gitignored.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run lint` | Lint the codebase |
| `npm run db:push` | Push the Drizzle schema to the database |
| `npm run db:seed` | Seed sample products |
| `npm run db:studio` | Open Drizzle Studio |

## Design Notes

- **State split by design:** Redux Toolkit owns client state (cart, toasts);
  TanStack Query owns server state (products, orders). No Redux thunks for
  fetching.
- **Money is validated on the server:** delivery zone and fee are checked
  server-side; totals sent by the client are never trusted.
- **Payment proofs are private:** proofs are referenced by ID and served
  only to the order owner or an admin, never by public URL.
