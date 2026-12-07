import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, variants } from "@/db/schema";
import type { OrderStatus } from "./constants";

/**
 * Stock follows the order status — one rule, one place, so the admin
 * status change (the only place that moves an order) can never drift
 * away from it. A future customer-cancel should call changeOrderStatus
 * too instead of writing its own stock logic.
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
