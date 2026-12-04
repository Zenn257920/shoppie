"use client";

import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { formatKs } from "@/lib/utils";
import { trackSchema } from "@/lib/checkout-schema";
import { useOrdersByPhone } from "@/hooks/useOrders";
import { showToast } from "@/store/uiSlice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderStatusBadge } from "@/components/ui/order-status-badge";

/** Guest order tracking — enter the phone used at checkout. */
export default function OrdersPage() {
  const dispatch = useDispatch();
  const [phoneInput, setPhoneInput] = useState("");
  const [phone, setPhone] = useState("");
  const { data: orders, isLoading, error } = useOrdersByPhone(phone);
  /** Per-field error from the Zod schema — same pattern as the admin
   * ProductFormFields (small text-destructive under the field, cleared
   * when the field is edited). */
  const [fieldError, setFieldError] = useState<string | null>(null);

  // The lookup finished and nothing matched this phone — toast once per
  // lookup (the inline "No orders found" line below stays as the
  // persistent copy; the toast is the immediate feedback).
  useEffect(() => {
    if (phone !== "" && !isLoading && orders && orders.length === 0) {
      dispatch(showToast("No orders found for this phone"));
    }
  }, [phone, isLoading, orders, dispatch]);

  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-extrabold tracking-[-0.02em]">
        Track your order
      </h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          // noValidate on the form (below) lets Zod be the only
          // validator — the browser's own required check would otherwise
          // fire first and the per-field message would never show.
          const parsed = trackSchema.safeParse({ phone: phoneInput });
          if (!parsed.success) {
            setFieldError(
              parsed.error.issues[0]?.message ?? "Enter a valid phone number",
            );
            return;
          }
          setFieldError(null);
          // The parsed phone is normalized (spaces/dashes stripped), so
          // it always matches what checkout stored.
          setPhone(parsed.data.phone);
        }}
        noValidate
        className="mb-6 flex gap-2"
      >
        <div className="flex-1">
          <Input
            value={phoneInput}
            onChange={(e) => {
              setPhoneInput(e.target.value);
              setFieldError(null);
            }}
            inputMode="tel"
            placeholder="Phone used at checkout (09-...)"
            className="flex-1"
          />
          {fieldError && (
            <p className="mt-1 text-xs font-bold text-destructive">
              {fieldError}
            </p>
          )}
        </div>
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
