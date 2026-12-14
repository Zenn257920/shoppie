import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";

/**
 * Admin sales chart data (batch 3): last 30 days including today.
 *
 * Basis (also stated in the dashboard UI):
 * - Non-cancelled orders only (pending / confirmed / delivering /
 *   delivered all count — the money is expected or already in).
 * - Revenue = orders.total_amount, i.e. items subtotal - promo
 *   discount + delivery fee. Top-product revenue is different on
 *   purpose: quantity * price_each per item, so it excludes the
 *   delivery fee and any promo discount.
 * - Days are Asia/Yangon calendar dates. orders.created_at is a naive
 *   timestamp stored in UTC (Postgres defaultNow() on Neon), and
 *   Drizzle reads it back as a UTC instant (it appends "+0000"), so
 *   bucketing that Date with Intl timeZone "Asia/Yangon" gives the
 *   Yangon day the customer actually ordered on.
 *
 * Deliberately NOT cached (no unstable_cache, unlike admin-cache.ts):
 * the admin wants current numbers on every dashboard load, and this
 * is two small queries over at most ~31 days of orders.
 *
 * Call only after requireAdmin() has checked the request (the admin
 * layout does this before the dashboard page renders).
 */

export interface SalesDay {
  /** Yangon calendar date, "YYYY-MM-DD". */
  date: string;
  /** Short axis label, e.g. "14 Dec". */
  label: string;
  /** Tooltip label, e.g. "Sun 14 Dec 2026". */
  fullLabel: string;
  /** Sum of total_amount for the day, integer Ks. */
  revenue: number;
  orderCount: number;
  isToday: boolean;
}

export interface SalesSummary {
  revenue: number;
  orderCount: number;
}

export interface TopProduct {
  /** order_items.product_name snapshot (survives product edits). */
  productName: string;
  quantity: number;
  /** Sum of quantity * price_each, integer Ks (no delivery fee). */
  revenue: number;
}

export interface SalesData {
  /** Exactly 30 days, oldest first, zero-filled, today last. */
  days: SalesDay[];
  today: SalesSummary;
  last7Days: SalesSummary;
  last30Days: SalesSummary;
  /** Top 5 by quantity sold in the 30-day window. */
  topProducts: TopProduct[];
  /** False when there were no non-cancelled orders in 30 days. */
  hasOrders: boolean;
}

const DAY_COUNT = 30;

/** "YYYY-MM-DD" for an instant, on the Yangon calendar. */
const yangonDayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Yangon",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function yangonDateKey(instant: Date): string {
  // formatToParts instead of trusting en-CA's separator/order.
  const parts = yangonDayFormat.formatToParts(instant);
  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Add whole days to a "YYYY-MM-DD" key (pure calendar maths, in UTC). */
function addDays(dateKey: string, days: number): string {
  const date = new Date(`${dateKey}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function dayLabels(dateKey: string): { label: string; fullLabel: string } {
  // Noon UTC on that calendar date, formatted in UTC, so the label is
  // exactly the Yangon date the key names — no timezone shift.
  const date = new Date(`${dateKey}T12:00:00Z`);
  const label = new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  }).format(date);
  const fullLabel = new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
  return { label, fullLabel };
}

function summarise(days: SalesDay[]): SalesSummary {
  return days.reduce<SalesSummary>(
    (acc, day) => ({
      revenue: acc.revenue + day.revenue,
      orderCount: acc.orderCount + day.orderCount,
    }),
    { revenue: 0, orderCount: 0 },
  );
}

export async function getSalesData(): Promise<SalesData> {
  const todayKey = yangonDateKey(new Date());
  const startKey = addDays(todayKey, -(DAY_COUNT - 1));

  // Fetch a padded window (31 days) and cut to the exact Yangon
  // 30-day window in JS below: the SQL bound only has to be a safe
  // superset, so no timezone arithmetic is needed in SQL. The exact
  // window starts at most 30 days ago (29 full days + today so far),
  // so 31 days always covers it whatever the server clock says.
  const recentNonCancelled = and(
    ne(orders.status, "cancelled"),
    sql`${orders.createdAt} >= now() - interval '31 days'`,
  );

  const [orderRows, itemRows] = await Promise.all([
    db
      .select({
        totalAmount: orders.totalAmount,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .where(recentNonCancelled),
    db
      .select({
        productName: orderItems.productName,
        quantity: orderItems.quantity,
        priceEach: orderItems.priceEach,
        orderCreatedAt: orders.createdAt,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(recentNonCancelled),
  ]);

  // Zero-filled 30 days, oldest first; orders land in their Yangon day.
  const days: SalesDay[] = Array.from({ length: DAY_COUNT }, (_, i) => {
    const date = addDays(startKey, i);
    return {
      date,
      ...dayLabels(date),
      revenue: 0,
      orderCount: 0,
      isToday: date === todayKey,
    };
  });
  const dayByKey = new Map(days.map((day) => [day.date, day]));

  for (const row of orderRows) {
    const day = dayByKey.get(yangonDateKey(row.createdAt));
    if (!day) continue; // in the 31-day pad, before the 30-day window
    day.revenue += row.totalAmount;
    day.orderCount += 1;
  }

  // Top products: same window, aggregated by the name snapshot so a
  // renamed/deleted product keeps its sales history.
  const byProduct = new Map<string, TopProduct>();
  for (const row of itemRows) {
    if (!dayByKey.has(yangonDateKey(row.orderCreatedAt))) continue;
    const entry = byProduct.get(row.productName) ?? {
      productName: row.productName,
      quantity: 0,
      revenue: 0,
    };
    entry.quantity += row.quantity;
    entry.revenue += row.quantity * row.priceEach;
    byProduct.set(row.productName, entry);
  }
  const topProducts = [...byProduct.values()]
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
    .slice(0, 5);

  const last30Days = summarise(days);
  return {
    days,
    today: summarise(days.slice(-1)),
    last7Days: summarise(days.slice(-7)),
    last30Days,
    topProducts,
    hasOrders: last30Days.orderCount > 0,
  };
}
