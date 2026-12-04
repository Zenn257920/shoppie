"use client";

import { useState } from "react";
import { formatKs } from "@/lib/utils";
import { useOrdersByPhone } from "@/hooks/useOrders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderStatusBadge } from "@/components/ui/order-status-badge";

/** Guest order tracking — enter the phone used at checkout. */
export default function OrdersPage() {
  const [phoneInput, setPhoneInput] = useState("");
  const [phone, setPhone] = useState("");
  const { data: orders, isLoading, error } = useOrdersByPhone(phone);

  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-extrabold tracking-[-0.02em]">
        Track your order
      </h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPhone(phoneInput.trim());
        }}
        className="mb-6 flex gap-2"
      >
        <Input
          value={phoneInput}
          onChange={(e) => setPhoneInput(e.target.value)}
          required
          inputMode="tel"
          placeholder="Phone used at checkout (09-...)"
          className="flex-1"
        />
        <Button type="submit">Track</Button>
      </form>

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
        <p className="text-muted-foreground">No orders found for this phone number.</p>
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
