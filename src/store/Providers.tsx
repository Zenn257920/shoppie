"use client";

import { useEffect, useState } from "react";
import { Provider } from "react-redux";
import { MotionConfig } from "framer-motion";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { store } from "./store";
import { addToCart, setDeliveryZone, type CartItem } from "./cartSlice";

const CART_STORAGE_KEY = "shoppie:cart:v1";

function isCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return ["variantId", "productId", "productName", "size", "color"].every(
    (key) => typeof item[key] === "string" && item[key] !== "",
  ) && (item.imageUrl === null || typeof item.imageUrl === "string")
    && typeof item.price === "number" && Number.isSafeInteger(item.price) && item.price >= 0
    && typeof item.quantity === "number" && Number.isSafeInteger(item.quantity) && item.quantity > 0;
}

/**
 * Client providers: Redux (cart + toast) and TanStack Query (server data).
 * The cart is persisted to localStorage so it survives a reload — the
 * server never sees the cart until checkout posts an order.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  // Load the saved cart once on mount, then save on every change.
  // Stored shape is { items, deliveryZone }; the old shape (a bare
  // items array) still hydrates — it just has no zone yet.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const saved: unknown = JSON.parse(raw);
        const items: unknown = Array.isArray(saved)
          ? saved
          : (saved as { items?: unknown } | null)?.items;
        if (Array.isArray(items) && items.length > 0) {
          // Hydrate through the store directly: one addToCart per item.
          for (const item of items) {
            if (isCartItem(item)) store.dispatch(addToCart(item));
          }
        }
        const zone = !Array.isArray(saved) &&
          saved !== null &&
          typeof saved === "object"
          ? (saved as { deliveryZone?: unknown }).deliveryZone
          : null;
        if (typeof zone === "string" && zone !== "") {
          store.dispatch(setDeliveryZone(zone));
        }
      }
    } catch {
      // Corrupt storage — start with an empty cart.
    }
    const unsubscribe = store.subscribe(() => {
      try {
        localStorage.setItem(
          CART_STORAGE_KEY,
          JSON.stringify({
            items: store.getState().cart.items,
            deliveryZone: store.getState().cart.deliveryZone,
          }),
        );
      } catch {
        // Storage full/blocked — the cart still works in memory.
      }
    });
    return unsubscribe;
  }, []);

  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        {/* DESIGN.md §27: one place for reduced-motion — transform
            animations drop out for prefers-reduced-motion users. */}
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
      </QueryClientProvider>
    </Provider>
  );
}
