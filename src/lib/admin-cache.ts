import { unstable_cache } from "next/cache";
import { count, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, products } from "@/db/schema";
import { getProductsWithVariants } from "@/lib/products";

const THREE_MINUTES = 180;

// Call these only after requireAdmin()/requireAdminOrStaff() has
// checked the request (orders: admin or staff; the rest: admin).
export const getAdminDashboardData = unstable_cache(async () => {
  const [productRows, orderRows, pendingRows, revenueRows, recentOrders] = await Promise.all([
    db.select({ value: count() }).from(products),
    db.select({ value: count() }).from(orders),
    db.select({ value: count() }).from(orders).where(eq(orders.status, "pending")),
    db.select({ value: sql<number>`coalesce(sum(${orders.totalAmount}), 0)` }).from(orders).where(ne(orders.status, "cancelled")),
    db.select({ id: orders.id, customerName: orders.customerName, totalAmount: orders.totalAmount, status: orders.status, createdAt: orders.createdAt })
      .from(orders).orderBy(desc(orders.createdAt)).limit(5),
  ]);
  return { productCount: productRows[0]?.value ?? 0, orderCount: orderRows[0]?.value ?? 0,
    pendingCount: pendingRows[0]?.value ?? 0, revenue: Number(revenueRows[0]?.value ?? 0), recentOrders };
}, ["admin-dashboard-v1"], { revalidate: THREE_MINUTES, tags: ["admin-dashboard"] });

export const getAdminProducts = unstable_cache(getProductsWithVariants,
  ["admin-products-v1"], { revalidate: THREE_MINUTES, tags: ["admin-products"] });

export const getAdminOrders = unstable_cache(async () => {
  const rows = await db.select().from(orders).orderBy(desc(orders.createdAt));
  if (rows.length === 0) return [];
  const items = await db.select().from(orderItems).where(inArray(orderItems.orderId, rows.map((row) => row.id)));
  return rows.map((order) => ({ ...order, items: items.filter((item) => item.orderId === order.id) }));
}, ["admin-orders-v1"], { revalidate: THREE_MINUTES, tags: ["admin-orders"] });
