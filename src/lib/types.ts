import type { orderItems, orders } from "@/db/schema";

/** An order with its line items, as the orders APIs return it. */
export type OrderWithItems = typeof orders.$inferSelect & {
  items: (typeof orderItems.$inferSelect)[];
};
