import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, variants } from "@/db/schema";
import type { OrderStatus } from "./constants";

/**
 * Stock follows the order status — one rule, one place, so the admin
 * status change and the customer cancel (cancelPendingOrder below)
 * can never drift away from it.
 *
 * Stock is taken at checkout and held while the order is in one of
 * these statuses. Leaving the set for "cancelled" gives the stock
 * back; coming back from "cancelled" takes it again:
 *
 * - holding (pending / confirmed / delivering) -> cancelled: the
 *   ordered quantities go back to their variants.
 * - cancelled -> holding: the quantities are taken again. The
 *   variants.stock >= 0 CHECK rejects it when stock has since run
 *   out (StockShortageError) — the order stays cancelled.
 * - everything else: stock untouched. In particular delivered ->
 *   cancelled does NOT restore (the goods are already with the
 *   customer), and cancelled -> cancelled restores nothing, so a
 *   double-cancel can never give the stock back twice.
 *
 * The status update and the stock updates run in one atomic Neon
 * HTTP batch (same pattern as checkout), so they can never half-apply.
 * A variant that no longer exists is a silent no-op for that line —
 * the update matches zero rows instead of failing the whole cancel.
 */

/** Orders in these statuses still hold the stock taken at checkout. */
export const STOCK_HOLDING_STATUSES: readonly OrderStatus[] = [
  "pending",
  "confirmed",
  "delivering",
];

export function holdsStock(status: string): boolean {
  return (STOCK_HOLDING_STATUSES as readonly string[]).includes(status);
}

/** Thrown when re-holding a cancelled order would make stock negative. */
export class StockShortageError extends Error {}

/**
 * Move an order to a new status, adjusting variant stock across the
 * holding boundary. Returns the updated order, or null when the order
 * does not exist. A no-op move (same status) returns the order as-is
 * without touching stock.
 */
export async function changeOrderStatus(
  orderId: string,
  nextStatus: OrderStatus,
) {
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);
  if (!order) return null;
  const prevStatus = order.status;
  if (prevStatus === nextStatus) return order;

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));

  const restore = holdsStock(prevStatus) && nextStatus === "cancelled";
  const retake = prevStatus === "cancelled" && holdsStock(nextStatus);
  if (!restore && !retake) {
    const [updated] = await db
      .update(orders)
      .set({ status: nextStatus, updatedAt: new Date() })
      .where(eq(orders.id, orderId))
      .returning();
    return updated ?? null;
  }

  // Items whose variant was deleted after the order finished have a
  // null variantId (ON DELETE SET NULL) — there is no stock row to
  // restore to or retake from, so they are skipped. Their order history
  // survives on the order_items snapshot (name / size / color / price).
  const stockItems = items.filter((item) => item.variantId !== null);
  try {
    const [updatedRows] = await db.batch([
      db
        .update(orders)
        .set({ status: nextStatus, updatedAt: new Date() })
        .where(eq(orders.id, orderId))
        .returning(),
      ...stockItems.map((item) =>
        db
          .update(variants)
          .set({
            stock: restore
              ? sql`${variants.stock} + ${item.quantity}`
              : sql`${variants.stock} - ${item.quantity}`,
          })
          .where(sql`${variants.id} = ${item.variantId}`),
      ),
    ]);
    return updatedRows[0] ?? null;
  } catch (error) {
    // Only the stock CHECK turns into a shortage: anything else (a
    // lost connection, a bad id) is still a real failure.
    if (
      retake &&
      error instanceof Error &&
      error.message.includes("variants_stock_nonnegative")
    ) {
      throw new StockShortageError(
        "Not enough stock to move this order back — some items have sold out since it was cancelled.",
      );
    }
    throw error;
  }
}

/**
 * Customer cancel (batch 2, 2026-12-14): a customer may cancel their
 * own order only while it is still "pending" — once the shop has
 * confirmed it, cancelling is the admin's call (changeOrderStatus).
 *
 * Everything happens in ONE SQL statement, so the status claim, the
 * stock restore and the promo usage give-back can never half-apply
 * or run twice:
 *
 * - `claimed` is the race guard: the UPDATE only matches while the
 *   order is still pending AND belongs to this customer, so if an
 *   admin confirms the order in the same moment, exactly one of the
 *   two wins — the loser updates zero rows and restores nothing.
 *   A second cancel (double tap, retry) likewise matches nothing,
 *   so stock can never be given back twice.
 * - `restored` follows the same stock rule as changeOrderStatus:
 *   pending holds stock, leaving for cancelled gives it back.
 *   Quantities are summed per variant first — one variant can sit
 *   on two order lines, and a plain UPDATE ... FROM would apply
 *   only one of them. Lines whose variant was deleted (variant_id
 *   NULL) match nothing, same as changeOrderStatus skipping them.
 * - `promo` hands the promo usage slot back (never below zero);
 *   a null promo_code matches nothing, as does a code the admin
 *   has since deleted.
 *
 * Postgres runs data-modifying CTEs exactly once even when the main
 * query only reads `claimed`, so all three parts always execute —
 * and because it is a single statement, they commit or fail as one.
 *
 * Returns true when this call claimed (cancelled) the order, false
 * when it was not pending, not the customer's, or did not exist —
 * the caller cannot tell those apart, which is deliberate.
 */
export async function cancelPendingOrder(
  orderId: string,
  userId: string,
): Promise<boolean> {
  const result = await db.execute<{ id: string }>(sql`
    WITH claimed AS (
      UPDATE orders
      SET status = 'cancelled', updated_at = now()
      WHERE id = ${orderId}
        AND user_id = ${userId}
        AND status = 'pending'
      RETURNING id, promo_code
    ),
    restored AS (
      UPDATE variants v
      SET stock = v.stock + oi.quantity
      FROM (
        SELECT variant_id, sum(quantity) AS quantity
        FROM order_items
        WHERE order_id = (SELECT id FROM claimed)
          AND variant_id IS NOT NULL
        GROUP BY variant_id
      ) oi
      WHERE v.id = oi.variant_id
      RETURNING v.id
    ),
    promo AS (
      UPDATE promo_codes
      SET used_count = greatest(used_count - 1, 0)
      WHERE code = (SELECT promo_code FROM claimed)
      RETURNING id
    )
    SELECT id FROM claimed
  `);
  return result.rows.length > 0;
}
