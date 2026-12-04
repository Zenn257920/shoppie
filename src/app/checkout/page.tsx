"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import {
  DELIVERY_FEE_KYATS,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_PROOF_REQUIRED,
  type PaymentMethod,
} from "@/lib/constants";
import { formatKs } from "@/lib/utils";
import {
  clearCart,
  selectCartItems,
  selectCartTotal,
} from "@/store/cartSlice";

/**
 * Checkout: name + phone + delivery address + payment method.
 * Works as guest (no login needed) — the order carries the customer
 * details. KBZPay / WavePay need a payment proof screenshot.
 */
export default function CheckoutPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const items = useSelector(selectCartItems);
  const subtotal = useSelector(selectCartTotal);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [placing, setPlacing] = useState(false);
  const [placedOrderId, setPlacedOrderId] = useState<string | null>(null);

  const needsProof = PAYMENT_PROOF_REQUIRED.includes(paymentMethod);
  const total = subtotal + DELIVERY_FEE_KYATS;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (items.length === 0) {
      setError("Your cart is empty.");
      return;
    }
    if (needsProof && !proofFile) {
      setError("Please attach your payment proof screenshot.");
      return;
    }
    setPlacing(true);
    try {
      let paymentProofUrl: string | undefined;
      if (proofFile) {
        const form = new FormData();
        form.append("file", proofFile);
        const upRes = await fetch("/api/upload-proof", {
          method: "POST",
          body: form,
        });
        const upJson = await upRes.json();
        if (!upRes.ok) throw new Error(upJson.error ?? "Proof upload failed");
        paymentProofUrl = upJson.url as string;
      }
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name.trim(),
          customerPhone: phone.trim(),
          deliveryAddress: address.trim(),
          paymentMethod,
          paymentProofUrl,
          items: items.map((i) => ({
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Checkout failed");
      dispatch(clearCart());
      setPlacedOrderId(json.order.id as string);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed");
    } finally {
      setPlacing(false);
    }
  }

  if (placedOrderId) {
    return (
      <div className="py-8 text-center">
        <h1 className="text-2xl font-bold">Order placed!</h1>
        <p className="mt-2 text-muted-foreground">
          Your order is <strong>pending</strong> — the shop will confirm it
          soon.
        </p>
        <p className="mt-4 text-sm text-muted-foreground">
          Order ID: <span className="font-mono">{placedOrderId}</span>
        </p>
        <div className="mt-6 flex justify-center gap-4">
          <Link href="/orders" className="underline">
            Track your order
          </Link>
          <Link href="/" className="underline">
            Continue shopping
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="py-12 text-center">
        <p className="text-muted-foreground">Your cart is empty.</p>
        <Link href="/" className="mt-4 inline-block underline">
          Continue shopping
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Checkout</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium">Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Phone</label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            inputMode="tel"
            placeholder="09-..."
            className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">
            Delivery address
          </label>
          <textarea
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            required
            rows={3}
            placeholder="Street, ward, township, city"
            className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2"
          />
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Payment method</p>
          <div className="space-y-2">
            {PAYMENT_METHODS.map((m) => (
              <label key={m} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === m}
                  onChange={() => setPaymentMethod(m)}
                />
                {PAYMENT_METHOD_LABELS[m]}
              </label>
            ))}
          </div>
        </div>
        {needsProof && (
          <div>
            <label className="mb-1 block text-sm font-medium">
              Payment proof (screenshot)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
              className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Upload the KBZPay / WavePay transfer screenshot.
            </p>
          </div>
        )}
        <div className="space-y-1 rounded-[20px] border border-ink/10 bg-white p-4">
          <p className="flex justify-between">
            <span>Items ({items.length})</span>
            <span>{formatKs(subtotal)}</span>
          </p>
          <p className="flex justify-between">
            <span>Delivery</span>
            <span>
              {DELIVERY_FEE_KYATS === 0
                ? "Free"
                : formatKs(DELIVERY_FEE_KYATS)}
            </span>
          </p>
          <p className="flex justify-between border-t pt-2 font-bold">
            <span>Total</span>
            <span>{formatKs(total)}</span>
          </p>
        </div>
        {error && <p className="text-sm text-ink">{error}</p>}
        <button
          type="submit"
          disabled={placing}
          className="w-full rounded-full bg-ink px-4 py-3 font-medium text-cream disabled:opacity-50"
        >
          {placing ? "Placing order…" : `Place order — ${formatKs(total)}`}
        </button>
        <button
          type="button"
          onClick={() => router.push("/cart")}
          className="w-full text-sm text-muted-foreground underline"
        >
          Back to cart
        </button>
      </form>
    </div>
  );
}
