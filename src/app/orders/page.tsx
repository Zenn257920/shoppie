"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type ColumnDef,
  type FilterFn,
  type Row,
} from "@tanstack/react-table";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/constants";
import { formatKs } from "@/lib/utils";
import type { OrderWithItems } from "@/lib/types";
import { useSession } from "@/lib/auth-client";
import { useMyOrders } from "@/hooks/useOrders";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DataTable,
  sortableHeader,
} from "@/components/ui/data-table";
import { OrderStatusBadge } from "@/components/ui/order-status-badge";

/** Global search: order id, product names, payment method, status. */
const myOrdersFilterFn: FilterFn<OrderWithItems> = (row, _columnId, query) => {
  const o = row.original;
  const haystack = [
    o.id,
    o.paymentMethod,
    o.deliveryAddress,
    ORDER_STATUS_LABELS[o.status as OrderStatus] ?? o.status,
    ...o.items.map((it) => it.productName),
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(String(query).toLowerCase());
};

/** My orders — the signed-in customer's own order history, newest
 * first. Guests are sent to /login: order history is account-only now
 * (the old guest track-by-phone form and /api/orders/track are gone).
 *
 * TanStack Table (DESIGN.md §16): sortable Date + Total, global
 * search, pagination, row expansion for delivery + payment detail.
 * Mobile cards are the same table rows — search and sort apply on
 * mobile too. */
export default function OrdersPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const { data: orders, isLoading, error } = useMyOrders();

  useEffect(() => {
    if (!isPending && !session?.user) router.push("/login?next=/orders");
  }, [isPending, session, router]);

  const columns = useMemo<ColumnDef<OrderWithItems, unknown>[]>(
    () => [
      {
        id: "order",
        header: "Order",
        accessorFn: (o) => o.id,
        enableSorting: false,
        cell: ({ row }) => (
          <span className="font-bold">#{row.original.id.slice(0, 8)}</span>
        ),
      },
      {
        id: "date",
        header: sortableHeader<OrderWithItems>("Date"),
        accessorFn: (o) => new Date(o.createdAt).getTime(),
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {new Date(row.original.createdAt).toLocaleString()}
          </span>
        ),
      },
      {
        id: "items",
        header: "Items",
        accessorFn: (o) =>
          o.items.map((it) => it.productName).join(", "),
        enableSorting: false,
        cell: ({ row }) => itemLines(row.original),
      },
      {
        accessorKey: "totalAmount",
        header: sortableHeader<OrderWithItems>("Total"),
        meta: { align: "right" },
        cell: ({ row }) => (
          <span className="font-display font-extrabold">
            {formatKs(row.original.totalAmount)}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        enableSorting: false,
        cell: ({ row }) => <OrderStatusBadge status={row.original.status} />,
      },
    ],
    [],
  );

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

  function itemLines(order: OrderWithItems) {
    return (
      <ul className="space-y-1 text-sm">
        {order.items.map((it) => (
          <li key={it.id}>
            {it.productName} ({it.size}, {it.color}) × {it.quantity} —{" "}
            {formatKs(it.priceEach * it.quantity)}
          </li>
        ))}
      </ul>
    );
  }

  function orderDetail(order: OrderWithItems) {
    return (
      <div className="space-y-1 text-sm">
        <p>
          <span className="font-bold">Deliver to: </span>
          {order.deliveryAddress}
        </p>
        <p>
          <span className="font-bold">Payment: </span>
          {order.paymentMethod}
        </p>
        <p className="break-all text-muted-foreground">
          Order {order.id}
        </p>
      </div>
    );
  }

  function mobileCard(row: Row<OrderWithItems>) {
    const o = row.original;
    return (
      <div className="rounded-[20px] border border-ink/10 bg-white p-4">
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
        <div className="mt-2">{itemLines(o)}</div>
        <div className="mt-3">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-expanded={row.getIsExpanded()}
            onClick={() => row.toggleExpanded()}
          >
            {row.getIsExpanded() ? "Hide details" : "Details"}
          </Button>
        </div>
        {row.getIsExpanded() && (
          <div className="mt-3 border-t border-ink/10 pt-3">
            {orderDetail(o)}
          </div>
        )}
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
        <DataTable
          columns={columns}
          data={orders}
          searchPlaceholder="Search orders…"
          globalFilterFn={myOrdersFilterFn}
          renderExpandedRow={(row) => orderDetail(row.original)}
          renderMobileCard={mobileCard}
        />
      )}
    </div>
  );
}
