import { unstable_cache } from "next/cache";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { getProductById, getProductsWithVariants } from "@/lib/products";

const THREE_MINUTES = 180;

// Product data is public (storefront + product detail need no account);
// authentication is checked by the gated pages and routes that call
// the order/account helpers below — never by these two.
export const getCachedProducts = unstable_cache(getProductsWithVariants,
  ["shop-products-v1"], { revalidate: THREE_MINUTES, tags: ["shop-products"] });

export const getCachedProduct = unstable_cache((id: string) => getProductById(id),
  ["shop-product-v1"], { revalidate: THREE_MINUTES, tags: ["shop-products"] });

// The user id is part of the cache key and auth is checked before calling.
export const getCachedMyOrders = unstable_cache(async (userId: string) => {
  const rows = await db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
  if (rows.length === 0) return [];
  const items = await db.select().from(orderItems).where(inArray(orderItems.orderId, rows.map((row) => row.id)));
  return rows.map((order) => ({ ...order, items: items.filter((item) => item.orderId === order.id) }));
}, ["my-orders-v1"], { revalidate: THREE_MINUTES, tags: ["my-orders"] });
