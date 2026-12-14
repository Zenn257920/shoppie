import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { promoCodes } from "@/db/schema";
import { formatKs } from "./utils";

/**
 * Promo codes (batch 2, 2026-12-14).
 *
 * Policy (fixed): the discount applies to the items subtotal ONLY —
 * the delivery fee is never discounted — and never exceeds the
 * subtotal, so an order total can never go below the delivery fee.
 * Percent discounts are floored to whole Ks. Money is integer Ks.
 *
 * The server validates everything (active, expiry, usage limit,
 * minimum order) against the server-computed subtotal; the client
 * only ever sends the typed code, never a discount amount.
 *
 * Neon HTTP has no interactive transactions, so claiming a usage
 * slot is a conditional UPDATE run before the order batch (same
 * pattern as the proof claim in src/lib/proofs.ts): it only matches
 * while the code is active and under its usage limit, so concurrent
 * checkouts cannot exceed the limit. If order creation then fails,
 * the claim is released again.
 */

export type PromoCodeRow = typeof promoCodes.$inferSelect;

/** Burmese customer-facing errors — shown at checkout as-is. */
export const PROMO_ERRORS = {
  notFound: "ပရိုမိုကုဒ် မမှန်ပါ။ ကုဒ်ကို စစ်ဆေးပြီး ထပ်ထည့်ပေးပါ။",
  inactive: "ဤပရိုမိုကုဒ်ကို လောလောဆယ် အသုံးပြု၍ မရပါ။",
  expired: "ဤပရိုမိုကုဒ် သက်တမ်းကုန်သွားပါပြီ။",
  usageLimit: "ဤပရိုမိုကုဒ် အသုံးပြုနိုင်သည့် အကြိမ်ရေ ပြည့်သွားပါပြီ။",
  belowMinimum: (minOrderAmount: number) =>
    `ဤပရိုမိုကုဒ်ကို ပစ္စည်းတန်ဖိုး အနည်းဆုံး ${formatKs(minOrderAmount)} ဝယ်ယူမှသာ အသုံးပြုနိုင်ပါသည်။`,
} as const;

/** Codes are stored uppercase — normalise whatever the customer typed. */
export function normalizePromoCode(raw: string): string {
  return raw.trim().toUpperCase();
}

/**
 * The Ks taken off the items subtotal. Percent is floored to whole
 * Ks; the result is capped at the subtotal and never negative.
 */
export function computeDiscount(
  row: Pick<PromoCodeRow, "discountType" | "discountValue">,
  subtotal: number,
): number {
  const raw =
    row.discountType === "percent"
      ? Math.floor((subtotal * row.discountValue) / 100)
      : row.discountValue;
  return Math.max(0, Math.min(raw, subtotal));
}

export type PromoValidation =
  | { ok: true; discountAmount: number }
  | { ok: false; error: string };

/**
 * Validate a promo row against the (server-computed) items subtotal.
 * `row` is null when no code with that name exists. Checks run in
 * customer-meaningful order: exists → active → not expired → usage
 * left → minimum order met.
 */
export function validatePromo(
  row: PromoCodeRow | null,
  subtotal: number,
  now: Date = new Date(),
): PromoValidation {
  if (!row) return { ok: false, error: PROMO_ERRORS.notFound };
  if (!row.active) return { ok: false, error: PROMO_ERRORS.inactive };
  if (row.expiresAt && row.expiresAt.getTime() <= now.getTime()) {
    return { ok: false, error: PROMO_ERRORS.expired };
  }
  if (row.usageLimit !== null && row.usedCount >= row.usageLimit) {
    return { ok: false, error: PROMO_ERRORS.usageLimit };
  }
  if (row.minOrderAmount !== null && subtotal < row.minOrderAmount) {
    return { ok: false, error: PROMO_ERRORS.belowMinimum(row.minOrderAmount) };
  }
  return { ok: true, discountAmount: computeDiscount(row, subtotal) };
}

/** Look up a code by its normalised (uppercase) form. */
export async function findPromoByCode(
  normalizedCode: string,
): Promise<PromoCodeRow | null> {
  const [row] = await db
    .select()
    .from(promoCodes)
    .where(eq(promoCodes.code, normalizedCode))
    .limit(1);
  return row ?? null;
}

/**
 * Claim one usage slot. The UPDATE only matches while the code is
 * active and under its usage limit, so two concurrent checkouts
 * racing for the last slot cannot both win — the loser gets false.
 */
export async function claimPromoUsage(id: string): Promise<boolean> {
  const rows = await db
    .update(promoCodes)
    .set({ usedCount: sql`${promoCodes.usedCount} + 1` })
    .where(
      and(
        eq(promoCodes.id, id),
        eq(promoCodes.active, true),
        or(
          isNull(promoCodes.usageLimit),
          lt(promoCodes.usedCount, promoCodes.usageLimit),
        ),
      ),
    )
    .returning({ id: promoCodes.id });
  return rows.length === 1;
}

/** Give a claimed slot back (order creation failed after the claim).
 * Floored at 0 so a double release can never drive the count negative. */
export async function releasePromoUsage(id: string): Promise<void> {
  await db
    .update(promoCodes)
    .set({ usedCount: sql`greatest(${promoCodes.usedCount} - 1, 0)` })
    .where(eq(promoCodes.id, id));
}
