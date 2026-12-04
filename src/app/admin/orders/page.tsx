"use client";

import { useState } from "react";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from "@/lib/constants";
import { formatKs } from "@/lib/utils";
import { useAdminOrders } from "@/hooks/useOrders";

/** Admin order list: change status, view payment proof. */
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

  if (isLoading) return <p className="text-muted-foreground">Loading…</p>;
  if (error) return <p className="text-ink">Could not load orders.</p>;
  if (!orders || orders.length === 0)
    return <p className="text-muted-foreground">No orders yet.</p>;

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Orders</h1>
      <ul className="space-y-4">
        {orders.map((o) => (
          <li key={o.id} className="rounded-[20px] border border-ink/10 bg-white p-4">
            <div className="flex flex-wrap justify-between gap-2">
              <p className="font-medium">
                {o.customerName} · {o.customerPhone} ·{" "}
                {formatKs(o.totalAmount)}
              </p>
              <select
                value={o.status}
                disabled={updating === o.id}
                onChange={(e) => changeStatus(o.id, e.target.value)}
                className="rounded-xl border px-2 py-1 text-sm"
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {ORDER_STATUS_LABELS[s as OrderStatus]}
                  </option>
                ))}
              </select>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {new Date(o.createdAt).toLocaleString()} · {o.paymentMethod} ·{" "}
              {o.deliveryAddress}
            </p>
            {o.paymentProofUrl && (
              <p className="mt-1 text-sm">
                <a
                  href={o.paymentProofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-ink underline"
                >
                  View payment proof
                </a>
              </p>
            )}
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
    </div>
  );
}
