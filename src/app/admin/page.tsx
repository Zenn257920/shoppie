import { count, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders, products } from "@/db/schema";
import { formatKs } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Admin dashboard: product / order counts + revenue so far. */
export default async function AdminDashboard() {
  const [productRows, orderRows, pendingRows, revenueRows] = await Promise.all([
    db.select({ value: count() }).from(products),
    db.select({ value: count() }).from(orders),
    db
      .select({ value: count() })
      .from(orders)
      .where(eq(orders.status, "pending")),
    db
      .select({ value: sql<number>`coalesce(sum(${orders.totalAmount}), 0)` })
      .from(orders)
      .where(ne(orders.status, "cancelled")),
  ]);

  const stats = [
    { label: "Products", value: String(productRows[0]?.value ?? 0) },
    { label: "Orders", value: String(orderRows[0]?.value ?? 0) },
    { label: "Pending orders", value: String(pendingRows[0]?.value ?? 0) },
    {
      label: "Revenue (excl. cancelled)",
      value: formatKs(Number(revenueRows[0]?.value ?? 0)),
    },
  ];

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Admin dashboard</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-[20px] border border-ink/10 bg-white p-4">
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className="mt-1 text-2xl font-bold">{s.value}</p>
          </div>
        ))}
      </div>
      <p className="mt-6 text-sm text-muted-foreground">
        New orders appear under Orders — confirm them and update the status
        as they move to delivering / delivered.
      </p>
    </div>
  );
}
