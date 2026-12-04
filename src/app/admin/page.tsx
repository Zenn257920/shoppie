import Link from "next/link";
import { count, desc, eq, ne, sql } from "drizzle-orm";
import { Banknote, Clock, Package, ShoppingBag } from "lucide-react";
import { db } from "@/db";
import { orders, products } from "@/db/schema";
import { formatKs } from "@/lib/utils";
import { OrderStatusBadge } from "@/components/ui/order-status-badge";

export const dynamic = "force-dynamic";

/** Admin dashboard: stats + the latest orders at a glance. */
export default async function AdminDashboard() {
  const [productRows, orderRows, pendingRows, revenueRows, recentOrders] =
    await Promise.all([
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
      db
        .select({
          id: orders.id,
          customerName: orders.customerName,
          totalAmount: orders.totalAmount,
          status: orders.status,
          createdAt: orders.createdAt,
        })
        .from(orders)
        .orderBy(desc(orders.createdAt))
        .limit(5),
    ]);

  const stats = [
    {
      label: "Products",
      value: String(productRows[0]?.value ?? 0),
      icon: Package,
      iconBg: "bg-blueberry",
    },
    {
      label: "Orders",
      value: String(orderRows[0]?.value ?? 0),
      icon: ShoppingBag,
      iconBg: "bg-lemon",
    },
    {
      label: "Pending orders",
      value: String(pendingRows[0]?.value ?? 0),
      icon: Clock,
      iconBg: "bg-apricot",
    },
    {
      label: "Revenue (excl. cancelled)",
      value: formatKs(Number(revenueRows[0]?.value ?? 0)),
      icon: Banknote,
      iconBg: "bg-pistachio",
    },
  ];

  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-extrabold tracking-[-0.02em]">
        Admin dashboard
      </h1>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="rounded-[20px] border border-ink/10 bg-white p-3 sm:p-4"
            >
              <div
                className={`mb-3 flex size-10 items-center justify-center rounded-full ${s.iconBg} text-ink`}
              >
                <Icon className="size-5" />
              </div>
              <p className="text-sm text-muted-foreground">{s.label}</p>
              {/* Mobile cards are ~156px wide — a 7-digit Ks total would
                  overflow at text-2xl, so the value is text-xl on phones
                  and wraps instead of overflowing. */}
              <p className="mt-1 break-words font-display text-xl font-extrabold leading-tight sm:text-2xl">
                {s.value}
              </p>
            </div>
          );
        })}
      </div>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.02em]">
            Recent orders
          </h2>
          <Link href="/admin/orders" className="text-sm font-bold underline">
            View all
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No orders yet — new orders appear here as soon as a customer
            checks out.
          </p>
        ) : (
          <ul className="space-y-2">
            {recentOrders.map((o) => (
              <li
                key={o.id}
                className="flex flex-wrap items-center gap-2 rounded-[20px] border border-ink/10 bg-white px-4 py-3"
              >
                <p className="min-w-0 flex-1 break-words font-bold">
                  {o.customerName} · {formatKs(o.totalAmount)}
                </p>
                <span className="text-sm text-muted-foreground">
                  {new Date(o.createdAt).toLocaleString()}
                </span>
                <OrderStatusBadge status={o.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
