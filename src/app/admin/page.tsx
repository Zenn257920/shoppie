import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/require-admin";
import { Banknote, Clock, Package, ReceiptText, ShoppingBag } from "lucide-react";
import { and, count, eq, inArray, isNotNull, or } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getAdminDashboardData } from "@/lib/admin-cache";
import { PAYMENT_PROOF_REQUIRED } from "@/lib/constants";
import { getSalesData } from "@/lib/sales";
import { formatKs } from "@/lib/utils";
import { RecentOrdersTable } from "@/components/admin/RecentOrdersTable";
import { SalesChart } from "@/components/admin/SalesChart";

export const dynamic = "force-dynamic";

/**
 * Orders awaiting payment-proof verification (Batch 1, item 6b).
 *
 * There is no separate "proof verified" flag: an order stays `pending`
 * until the admin checks the proof and confirms it, so proof-pending =
 * prepaid method (KBZPay / WavePay) + status `pending` + a proof
 * actually uploaded (private paymentProofId, or the legacy public
 * paymentProofUrl on pre-Fix-1 rows). COD pending orders need no proof
 * check and are excluded.
 *
 * Queried directly here (not via the 3-minute admin-dashboard cache)
 * so the count is fresh — proofs are promised a check within 1 hour.
 * Staff are redirected to Orders above; APIs check roles too.
 */
async function getProofPendingCount(): Promise<number> {
  const rows = await db
    .select({ value: count() })
    .from(orders)
    .where(
      and(
        eq(orders.status, "pending"),
        inArray(orders.paymentMethod, PAYMENT_PROOF_REQUIRED),
        or(
          isNotNull(orders.paymentProofId),
          isNotNull(orders.paymentProofUrl),
        ),
      ),
    );
  return rows[0]?.value ?? 0;
}

/** Admin dashboard: stats + the latest orders at a glance. */
export default async function AdminDashboard() {
  // Staff may only use Orders (2026-12-19) — send them there. The
  // layout already ensured admin-or-staff, so non-admin = staff.
  if (!(await requireAdmin())) redirect("/admin/orders");
  // Sales data is fetched fresh on every load (see src/lib/sales.ts) —
  // no dashboard cache, so the chart always shows current numbers.
  const [{ productCount, orderCount, pendingCount, revenue, recentOrders }, proofPendingCount, salesData] =
    await Promise.all([getAdminDashboardData(), getProofPendingCount(), getSalesData()]);

  const stats: {
    label: string;
    value: string;
    icon: typeof Package;
    iconBg: string;
    /** When set, the whole card links there (proof card → orders). */
    href?: string;
    /** Draw the eye to a non-zero value that needs action. */
    highlight?: boolean;
  }[] = [
    {
      label: "Products",
      value: String(productCount),
      icon: Package,
      iconBg: "bg-blueberry",
    },
    {
      label: "Orders",
      value: String(orderCount),
      icon: ShoppingBag,
      iconBg: "bg-lemon",
    },
    {
      label: "Pending orders",
      value: String(pendingCount),
      icon: Clock,
      iconBg: "bg-apricot",
    },
    {
      label: "Proofs to verify",
      value: String(proofPendingCount),
      icon: ReceiptText,
      iconBg: "bg-strawberry",
      href: "/admin/orders",
      highlight: proofPendingCount > 0,
    },
    {
      label: "Revenue (excl. cancelled)",
      value: formatKs(revenue),
      icon: Banknote,
      iconBg: "bg-pistachio",
    },
  ];

  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-extrabold tracking-[-0.02em]">
        Admin dashboard
      </h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {stats.map((s) => {
          const Icon = s.icon;
          const cardClassName =
            "rounded-[20px] border border-ink/10 bg-white p-3 sm:p-4";
          const cardContent = (
            <>
              <div
                className={`mb-3 flex size-10 items-center justify-center rounded-full ${s.iconBg} text-ink`}
              >
                <Icon className="size-5" />
              </div>
              <p className="text-sm text-muted-foreground">{s.label}</p>
              {/* Mobile cards are ~156px wide — a 7-digit Ks total would
                  overflow at text-2xl, so the value is text-xl on phones
                  and wraps instead of overflowing. */}
              <p
                className={`mt-1 break-words font-display text-xl font-extrabold leading-tight sm:text-2xl ${
                  s.highlight ? "text-brand-deep" : ""
                }`}
              >
                {s.value}
              </p>
            </>
          );
          return s.href ? (
            <Link
              key={s.label}
              href={s.href}
              className={`${cardClassName} transition-colors hover:border-ink/30`}
            >
              {cardContent}
            </Link>
          ) : (
            <div key={s.label} className={cardClassName}>
              {cardContent}
            </div>
          );
        })}
      </div>

      <SalesChart data={salesData} />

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
          <RecentOrdersTable orders={recentOrders} />
        )}
      </section>
    </div>
  );
}
