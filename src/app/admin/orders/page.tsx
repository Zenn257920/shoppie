"use client";

import { useState } from "react";
import { useDispatch } from "react-redux";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from "@/lib/constants";
import { formatKs } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { OrderWithItems } from "@/lib/types";
import { useAdminOrders } from "@/hooks/useOrders";
import { showErrorToast, showToast } from "@/store/uiSlice";
import { Skeleton } from "@/components/ui/skeleton";
import {
  OrderStatusBadge,
  STATUS_BG_CLASS,
  STATUS_DOT_CLASS,
} from "@/components/ui/order-status-badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/**
 * Admin order list: change status, view payment proof.
 *
 * Layout (DESIGN.md §13): a proper table on desktop, card rows on
 * mobile. Both share the same status-change handler.
 */
export default function AdminOrdersPage() {
  const dispatch = useDispatch();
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
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!res.ok) throw new Error(data.error ?? "Update failed");
      await refetch();
      dispatch(showToast("Order status updated"));
    } catch (e) {
      dispatch(
        showErrorToast(e instanceof Error ? e.message : "Update failed"),
      );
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
    const status = order.status as OrderStatus;
    return (
      // shadcn Select (not the old native <select>): the closed state
      // shows the FULL status text on a coloured pill (yellow / blue /
      // orange / green / red per DESIGN.md §13 — the native control
      // truncated to "Deliv…"), and the open menu is a styled cream
      // panel, not the OS-native list. The dots are solid colours so
      // each status reads clearly at small size.
      // The table wrapper is overflow-x-auto and the mobile card is
      // full-width, so the 176px trigger never overflows at 360px.
      <Select
        value={status}
        disabled={updating === order.id}
        onValueChange={(value) => changeStatus(order.id, value)}
      >
        <SelectTrigger
          aria-label={`Status for order from ${order.customerName}`}
          className={cn(
            "w-full sm:w-44",
            STATUS_BG_CLASS[status] ?? "bg-muted",
          )}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ORDER_STATUSES.map((s) => (
            <SelectItem key={s} value={s}>
              <span
                className={cn(
                  "size-3 shrink-0 rounded-full",
                  STATUS_DOT_CLASS[s as OrderStatus] ?? "bg-muted",
                )}
              />
              {ORDER_STATUS_LABELS[s as OrderStatus]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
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
