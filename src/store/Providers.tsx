"use client";

import { useEffect, useState } from "react";
import { Provider } from "react-redux";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { store } from "./store";
import { addToCart, type CartItem } from "./cartSlice";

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
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const items: unknown = JSON.parse(raw);
        if (Array.isArray(items) && items.length > 0) {
          // Hydrate through the store directly: one addToCart per item.
          for (const item of items) {
            if (isCartItem(item)) store.dispatch(addToCart(item));
          }
        }
      }
    } catch {
      // Corrupt storage — start with an empty cart.
    }
    const unsubscribe = store.subscribe(() => {
      try {
        localStorage.setItem(
          CART_STORAGE_KEY,
          JSON.stringify(store.getState().cart.items),
        );
      } catch {
        // Storage full/blocked — the cart still works in memory.
      }
    });
    return unsubscribe;
  }, []);

  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </Provider>
  );
}
