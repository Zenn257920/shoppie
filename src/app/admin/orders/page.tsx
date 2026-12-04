"use client";

import { useState } from "react";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from "@/lib/constants";
import { formatKs } from "@/lib/utils";
import type { OrderWithItems } from "@/lib/types";
import { useAdminOrders } from "@/hooks/useOrders";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderStatusBadge } from "@/components/ui/order-status-badge";

/**
 * Admin order list: change status, view payment proof.
 *
 * Layout (DESIGN.md §13): a proper table on desktop, card rows on
 * mobile. Both share the same status-change handler.
 */
export default function AdminOrdersPage() {
  const { data: orders, isLoading, error, refetch } = useAdminOrders();
  const [updating, setUpdating] = useState<string | null>(null);

  async function changeStatus(orderId: string, status: string) {
    setUpdating(orderId);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Update failed");
      await refetch();
    } finally {
      setUpdating(null);
    }
  }

  if (isLoading) {
    return (
      <div>
        <h1 className="mb-4 font-display text-2xl font-extrabold tracking-[-0.02em]">
          Orders
        </h1>
        <ul className="space-y-4" aria-label="Loading orders">
          {[0, 1, 2].map((i) => (
            <li key={i} className="rounded-[20px] border border-ink/10 bg-white p-4">
              <div className="flex justify-between gap-2">
                <Skeleton className="h-5 w-40 sm:w-56" />
                <Skeleton className="h-8 w-24 rounded-full sm:w-32" />
              </div>
              <Skeleton className="mt-2 h-4 w-full max-w-72" />
              <Skeleton className="mt-3 h-4 w-2/3" />
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (error) return <p className="text-sm font-bold text-destructive">Could not load orders.</p>;
  if (!orders || orders.length === 0)
    return (
      <div>
        <h1 className="mb-4 font-display text-2xl font-extrabold tracking-[-0.02em]">
          Orders
        </h1>
        <p className="text-muted-foreground">No orders yet.</p>
      </div>
    );

  function statusSelect(order: OrderWithItems) {
    return (
      <select
        value={order.status}
        disabled={updating === order.id}
        onChange={(e) => changeStatus(order.id, e.target.value)}
        className="h-10 w-full rounded-full border border-ink/15 bg-white px-3 py-2 text-sm font-bold text-ink outline-none focus-visible:border-ink disabled:opacity-50"
        aria-label={`Status for order from ${order.customerName}`}
      >
        {ORDER_STATUSES.map((s) => (
          <option key={s} value={s}>
            {ORDER_STATUS_LABELS[s as OrderStatus]}
          </option>
        ))}
      </select>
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

  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-extrabold tracking-[-0.02em]">
        Orders
      </h1>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-[20px] border border-ink/10 bg-white md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-ink/10 text-muted-foreground">
              <th className="px-4 py-3 font-bold">Order</th>
              <th className="px-4 py-3 font-bold">Customer</th>
              <th className="px-4 py-3 font-bold">Items</th>
              <th className="px-4 py-3 font-bold">Total</th>
              <th className="px-4 py-3 font-bold">Status</th>
              <th className="px-4 py-3 font-bold">Update</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-b border-ink/10 align-top last:border-b-0">
                <td className="px-4 py-3">
                  <p className="font-bold">#{o.id.slice(0, 8)}</p>
                  <p className="text-muted-foreground">
                    {new Date(o.createdAt).toLocaleString()}
                  </p>
                  <p className="text-muted-foreground">{o.paymentMethod}</p>
                  {o.paymentProofUrl && (
                    <a
                      href={o.paymentProofUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold underline"
                    >
                      View payment proof
                    </a>
                  )}
                </td>
                <td className="px-4 py-3">
                  <p className="font-bold">{o.customerName}</p>
                  <p className="text-muted-foreground">{o.customerPhone}</p>
                  <p className="text-muted-foreground">{o.deliveryAddress}</p>
                </td>
                <td className="px-4 py-3">{itemLines(o)}</td>
                <td className="px-4 py-3 font-display font-extrabold">
                  {formatKs(o.totalAmount)}
                </td>
                <td className="px-4 py-3">
                  <OrderStatusBadge status={o.status} />
                </td>
                <td className="px-4 py-3">{statusSelect(o)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <ul className="space-y-4 md:hidden">
        {orders.map((o) => (
          <li key={o.id} className="rounded-[20px] border border-ink/10 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold">
                {o.customerName} · {o.customerPhone} ·{" "}
                {formatKs(o.totalAmount)}
              </p>
              <OrderStatusBadge status={o.status} />
            </div>
            <p className="mt-1 break-words text-sm text-muted-foreground">
              {new Date(o.createdAt).toLocaleString()} · {o.paymentMethod} ·{" "}
              {o.deliveryAddress}
            </p>
            {o.paymentProofUrl && (
              <p className="mt-1 text-sm">
                <a
                  href={o.paymentProofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold underline"
                >
                  View payment proof
                </a>
              </p>
            )}
            <div className="mt-2">{itemLines(o)}</div>
            <div className="mt-3">{statusSelect(o)}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
