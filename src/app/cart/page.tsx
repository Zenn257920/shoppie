"use client";

import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { DELIVERY_FEE_KYATS } from "@/lib/constants";
import { formatKs } from "@/lib/utils";
import {
  clearCart,
  removeFromCart,
  selectCartItems,
  selectCartTotal,
  setQuantity,
} from "@/store/cartSlice";

/** Shopping cart (Redux client state). */
export default function CartPage() {
  const items = useSelector(selectCartItems);
  const subtotal = useSelector(selectCartTotal);
  const dispatch = useDispatch();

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
      <h1 className="mb-4 text-2xl font-bold">Cart</h1>
      <ul className="space-y-3">
        {items.map((item) => (
          <li
            key={item.variantId}
            className="flex items-center gap-3 rounded-[20px] border border-ink/10 bg-white p-3"
          >
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-lemon text-xl font-bold text-ink/40">
              {item.productName.charAt(0)}
            </div>
            <div className="flex-1">
              <p className="font-medium">{item.productName}</p>
              <p className="text-sm text-muted-foreground">
                {item.size} · {item.color} · {formatKs(item.price)} each
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  dispatch(
                    setQuantity({
                      variantId: item.variantId,
                      quantity: item.quantity - 1,
                    }),
                  )
                }
                className="rounded-xl border px-2 py-1"
              >
                −
              </button>
              <span className="w-5 text-center">{item.quantity}</span>
              <button
                type="button"
                onClick={() =>
                  dispatch(
                    setQuantity({
                      variantId: item.variantId,
                      quantity: item.quantity + 1,
                    }),
                  )
                }
                className="rounded-xl border px-2 py-1"
              >
                +
              </button>
            </div>
            <p className="w-24 text-right font-semibold">
              {formatKs(item.price * item.quantity)}
            </p>
            <button
              type="button"
              onClick={() => dispatch(removeFromCart(item.variantId))}
              className="text-sm text-ink hover:underline"
            >
              Remove
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-6 space-y-1 rounded-[20px] border border-ink/10 bg-white p-4">
        <p className="flex justify-between">
          <span>Subtotal</span>
          <span>{formatKs(subtotal)}</span>
        </p>
        <p className="flex justify-between">
          <span>Delivery</span>
          <span>
            {DELIVERY_FEE_KYATS === 0 ? "Free" : formatKs(DELIVERY_FEE_KYATS)}
          </span>
        </p>
        <p className="flex justify-between border-t pt-2 font-bold">
          <span>Total</span>
          <span>{formatKs(subtotal + DELIVERY_FEE_KYATS)}</span>
        </p>
      </div>

      <div className="mt-4 flex gap-3">
        <Link
          href="/checkout"
          className="flex-1 rounded-full bg-ink px-4 py-3 text-center font-medium text-cream"
        >
          Checkout
        </Link>
        <button
          type="button"
          onClick={() => dispatch(clearCart())}
          className="rounded-full border border-ink/15 bg-white px-4 py-3"
        >
          Clear cart
        </button>
      </div>
    </div>
  );
}
