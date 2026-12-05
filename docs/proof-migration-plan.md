# Payment-proof migration plan — public URLs → private storage

**Status: PLAN ONLY (2026-12-05). Nothing in this file has been run.
Do not change or delete any production data or old files until every
step below is checked off in order.**

## Why

Before Fix 1, KBZPay / WavePay proofs were stored as PUBLIC Vercel
Blob URLs (or local `public/uploads/` files) in
`orders.payment_proof_url` — anyone with the link could open a
customer's payment screenshot. Since Fix 1, new proofs live in
private storage only (`proofs` table + `orders.payment_proof_id`)
and are served through the authenticated `GET /api/proofs/[id]`
route. The old rows must be moved the same way.

## Preconditions (do these first)

1. Fix 1 code is deployed (commit with migration 0004 applied to
   production Neon — `drizzle/0004_panoramic_silhouette.sql` adds the
   `proofs` table + `orders.payment_proof_id`).
2. A **private** Blob store exists (Vercel project → Storage →
   Create Database → Blob → access **Private**, e.g. name
   `shoppie-proofs-private`) and its read-write token is set as
   `PROOF_BLOB_READ_WRITE_TOKEN` in Vercel (Production). The existing
   public store (`shoppie-blob`, `BLOB_READ_WRITE_TOKEN`) stays as-is
   for product photos — do not reuse its token for proofs (a private
   put to a public store is rejected).
3. Back up the orders table first (Neon dashboard → backup, or
   export `SELECT id, user_id, payment_method, payment_proof_url,
   created_at FROM orders WHERE payment_proof_url IS NOT NULL`).

## Step 1 — Inventory (read-only)

Run on production (Neon SQL editor or a read-only script):

```sql
SELECT id, user_id, payment_method, payment_proof_url, created_at
FROM orders
WHERE payment_proof_url IS NOT NULL
ORDER BY created_at;
```

Record: how many rows, which are Blob URLs
(`https://….public.blob.vercel-storage.com/proofs/…`) vs local
paths (`/uploads/…`), and whether any has `user_id IS NULL`
(guest/legacy orders — see Step 2).

## Step 2 — Move one proof at a time (server-side script)

For each inventoried order, in `created_at` order, a one-off
server script (run from a machine with the production env, never
from the shop frontend) does:

1. Download the bytes from the public URL (server-side `fetch`;
   for `/uploads/…` paths read the file from the old deployment —
   if the file is already gone, mark the row "proof file missing"
   and stop for that row, do not delete anything).
2. Verify the bytes are a real JPG/PNG/WebP (same magic-byte check
   as `src/lib/proof-storage.ts` `detectImageType`).
3. Upload the bytes to the private store (`put` with
   `access: "private"`, token `PROOF_BLOB_READ_WRITE_TOKEN`).
4. Insert a `proofs` row: `user_id` = the order's `user_id`
   (for `user_id IS NULL` rows, use the admin account's id and note
   it — the proof is then admin-viewable; there is no customer
   account to tie it to), `storage_key` = the private Blob
   pathname, `content_type` + `size_bytes` from the upload.
5. Set `orders.payment_proof_id` to the new proof id — but leave
   `payment_proof_url` in place for now (rollback needs it).
6. Verify: `GET /api/proofs/<new id>` as the admin returns the
   same bytes (compare SHA-256 of the downloaded public bytes with
   the bytes served by the private route). Only when the hashes
   match is that row done.

Stop the whole run on the first failure; fix it before continuing.

## Step 3 — Verify everything, then delete the public copies

1. Re-run the Step 1 query: every row must now have
   `payment_proof_id IS NOT NULL`, and a spot check of
   `GET /api/proofs/<id>` as the order owner must return the image.
2. Only then delete the public files: Blob `del` on each old public
   pathname (with the public store's token), and remove any
   `public/uploads/` proof files. Product photos are NOT in this
   list — never delete a `products/…` blob.
3. Confirm the old public URLs now 404.

## Step 4 — Retire the old column (later, separate change)

Once Step 3 is verified and the shop has run normally for a few
days, a follow-up migration may drop `orders.payment_proof_url`
(and the legacy fallback in `src/app/admin/orders/page.tsx`).
Do not drop it in the same change as the move — the URL is the
rollback path until the move is proven.

## Rollback

- Before Step 3, rollback is trivial: set the affected rows'
  `payment_proof_id` back to NULL (the public URLs were never
  touched) and the admin page falls back to the old links.
- After Step 3 (public files deleted), rollback is the backup from
  Preconditions step 3 + re-uploading from it — which is why Step 3
  waits for byte-identical verification of every row.

## What this plan deliberately does NOT do

- No production data is changed by writing this plan.
- No old file is deleted before its private copy is verified.
- No proof is ever re-exposed publicly during the move.
