"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatKs } from "@/lib/utils";
import { useSession } from "@/lib/auth-client";
import { useMyOrders } from "@/hooks/useOrders";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderStatusBadge } from "@/components/ui/order-status-badge";

/** My orders — the signed-in customer's own order history, newest
 * first. Guests are sent to /login: order history is account-only now
 * (the old guest track-by-phone form and /api/orders/track are gone). */
export default function OrdersPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const { data: orders, isLoading, error } = useMyOrders();

  useEffect(() => {
    if (!isPending && !session?.user) router.push("/login");
  }, [isPending, session, router]);

  // While the session loads — or for a guest on the way to /login —
  // show the heading + skeletons, never another customer's orders.
  if (isPending || !session?.user) {
    return (
      <div>
        <h1 className="mb-4 font-display text-2xl font-extrabold tracking-[-0.02em]">
          My orders
        </h1>
        <ul className="space-y-4" aria-label="Loading orders">
          {[0, 1].map((i) => (
            <li key={i} className="rounded-[20px] border border-ink/10 bg-white p-4">
              <div className="flex justify-between gap-2">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
              <Skeleton className="mt-2 h-4 w-64" />
              <Skeleton className="mt-3 h-4 w-3/4" />
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-extrabold tracking-[-0.02em]">
        My orders
      </h1>

      {isLoading && (
        <ul className="space-y-4" aria-label="Loading orders">
          {[0, 1].map((i) => (
            <li key={i} className="rounded-[20px] border border-ink/10 bg-white p-4">
              <div className="flex justify-between gap-2">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
              <Skeleton className="mt-2 h-4 w-64" />
              <Skeleton className="mt-3 h-4 w-3/4" />
            </li>
          ))}
        </ul>
      )}
      {error && <p className="text-sm font-bold text-destructive">Could not load orders.</p>}
      {orders && orders.length === 0 && (
        <div className="py-8 text-center">
          <p className="text-muted-foreground">
            You haven&apos;t placed any orders yet.
          </p>
          <Button asChild className="mt-4">
            <Link href="/">Continue shopping</Link>
          </Button>
        </div>
      )}
      {orders && orders.length > 0 && (
        <ul className="space-y-4">
          {orders.map((o) => (
            <li key={o.id} className="rounded-[20px] border border-ink/10 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold">
                  Order {o.id.slice(0, 8)} · {formatKs(o.totalAmount)}
                </p>
                <OrderStatusBadge status={o.status} />
              </div>
              <p className="mt-1 break-words text-sm text-muted-foreground">
                {new Date(o.createdAt).toLocaleString()} · {o.paymentMethod} ·{" "}
                {o.deliveryAddress}
              </p>
              <ul className="mt-2 space-y-1 text-sm">
                {o.items.map((it) => (
                  <li key={it.id}>
                    {it.productName} ({it.size}, {it.color}) × {it.quantity} —{" "}
                    {formatKs(it.priceEach * it.quantity)}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
