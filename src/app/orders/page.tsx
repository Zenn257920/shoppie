"use client";

import { useState } from "react";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/constants";
import { formatKs } from "@/lib/utils";
import { useOrdersByPhone } from "@/hooks/useOrders";

/** Guest order tracking — enter the phone used at checkout. */
export default function OrdersPage() {
  const [phoneInput, setPhoneInput] = useState("");
  const [phone, setPhone] = useState("");
  const { data: orders, isLoading, error } = useOrdersByPhone(phone);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Track your order</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPhone(phoneInput.trim());
        }}
        className="mb-6 flex gap-2"
      >
        <input
          value={phoneInput}
          onChange={(e) => setPhoneInput(e.target.value)}
          required
          inputMode="tel"
          placeholder="Phone used at checkout (09-...)"
          className="flex-1 rounded-xl border border-ink/15 bg-white px-3 py-2"
        />
        <button
          type="submit"
          className="rounded-full bg-ink px-4 py-2 text-cream"
        >
          Track
        </button>
      </form>

      {isLoading && <p className="text-muted-foreground">Loading…</p>}
      {error && <p className="text-ink">Could not load orders.</p>}
      {orders && orders.length === 0 && (
        <p className="text-muted-foreground">No orders found for this phone number.</p>
      )}
      {orders && orders.length > 0 && (
        <ul className="space-y-4">
          {orders.map((o) => (
            <li key={o.id} className="rounded-[20px] border border-ink/10 bg-white p-4">
              <div className="flex justify-between gap-2">
                <p className="font-medium">
                  Order {o.id.slice(0, 8)} · {formatKs(o.totalAmount)}
                </p>
                <span className="rounded-full bg-lemon px-2 py-0.5 text-xs">
                  {ORDER_STATUS_LABELS[o.status as OrderStatus] ?? o.status}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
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
