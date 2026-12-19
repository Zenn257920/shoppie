import { and, eq, isNotNull, isNull, ne } from "drizzle-orm";
import { db } from "@/db";
import { proofs } from "@/db/schema";

/**
 * Proof claim helpers (Fix 1, 2026-12-05).
 *
 * A proof is single-use: `proofs.order_id` is UNIQUE, and the claim
 * below only matches while it is still NULL. Two concurrent
 * checkouts claiming the same proof race on that one UPDATE — the
 * loser's WHERE matches zero rows, so only one order can ever hold
 * a proof. Neon HTTP has no interactive transactions (see
 * src/db/index.ts), so the claim is a separate statement run BEFORE
 * the order-creation batch, and the batch failure path releases it
 * again (see src/app/api/checkout/route.ts). Known edge: if the
 * server crashes between the claim and the batch, the proof stays
 * claimed by an order id that was never created — the buyer simply
 * re-uploads the screenshot (cheap; the proof itself is untouched).
 */

/** Claim a proof for an order. True when this caller won the claim. */
export async function claimProofForOrder({
  proofId,
  userId,
  orderId,
}: {
  proofId: string;
  userId: string;
  orderId: string;
}): Promise<boolean> {
  const rows = await db
    .update(proofs)
    .set({ orderId })
    .where(
      and(
        eq(proofs.id, proofId),
        eq(proofs.userId, userId),
        isNull(proofs.orderId),
      ),
    )
    .returning({ id: proofs.id });
  return rows.length === 1;
}

/** Release a claim (order creation failed after the claim). Only
 * releases when the proof is still claimed by THIS order, so a
 * successful order can never lose its proof to a late retry. */
export async function releaseProofClaim({
  proofId,
  orderId,
}: {
  proofId: string;
  orderId: string;
}): Promise<void> {
  await db
    .update(proofs)
    .set({ orderId: null })
    .where(and(eq(proofs.id, proofId), eq(proofs.orderId, orderId)));
}

/**
 * Duplicate-slip check (2026-12-19). Every proof upload stores the
 * SHA-256 of the image bytes (proofs.file_hash, computed server-side
 * in /api/upload-proof). When a proof with the same hash is already
 * attached to an order:
 * - a DIFFERENT account's order → the new upload/checkout is
 *   rejected (one person's payment screenshot can never pay for
 *   another person's order);
 * - the SAME account's earlier order → allowed, but the new order
 *   is flagged orders.proof_duplicate_warning so admin/staff see a
 *   warning and verify by eye (a genuine re-order can look like
 *   this; so can reuse — a human decides).
 * Exact bytes only: re-screenshotting or cropping changes the hash
 * and is not caught — this stops the lazy exact-file reuse, it is
 * not proof of payment by itself. Proofs uploaded before file_hash
 * existed (hash NULL) are never matched.
 */
export const DUPLICATE_PROOF_ERROR =
  "This payment screenshot was already used for another order. Please upload a new screenshot. / ဒီငွေလွှဲပြေစာ ပုံကို အခြားအော်ဒါမှာ သုံးပြီးသားဖြစ်ပါတယ်။ ပြေစာအသစ် တင်ပေးပါ။";

export interface DuplicateProofCheck {
  /** Same hash already on another account's order → reject. */
  otherUser: boolean;
  /** Same hash already on this account's earlier order → warn. */
  sameUser: boolean;
}

export async function checkDuplicateProof({
  fileHash,
  userId,
  excludeProofId,
}: {
  fileHash: string | null;
  userId: string;
  excludeProofId?: string;
}): Promise<DuplicateProofCheck> {
  if (!fileHash) return { otherUser: false, sameUser: false };
  const rows = await db
    .select({ userId: proofs.userId })
    .from(proofs)
    .where(
      and(
        eq(proofs.fileHash, fileHash),
        isNotNull(proofs.orderId),
        excludeProofId ? ne(proofs.id, excludeProofId) : undefined,
      ),
    );
  return {
    otherUser: rows.some((row) => row.userId !== userId),
    sameUser: rows.some((row) => row.userId === userId),
  };
}
