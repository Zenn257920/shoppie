import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

// Client state only: what is IN the cart. The product list itself is
// server state (TanStack Query / server components) — never Redux.
// Same split as the Diamond Shop (Kaung's architecture correction
// 2026-11-24): Redux Toolkit for client state, TanStack Query for
// server state, no Redux thunks for fetching.

export interface CartItem {
  variantId: string;
  productId: string;
  productName: string;
  size: string;
  color: string;
  price: number; // Ks, snapshotted when added
  imageUrl: string | null;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  /** Delivery zone id (src/lib/delivery-zones.ts) picked in the cart
   * or on checkout, or null when nothing is picked yet. It is part of
   * the persisted cart (see Providers) so the choice survives going
   * back and forth between cart and checkout. */
  deliveryZone: string | null;
}

const initialState: CartState = { items: [], deliveryZone: null };

export const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    addToCart(
      state,
      action: PayloadAction<Omit<CartItem, "quantity"> & { quantity?: number }>,
    ) {
      const qty = action.payload.quantity ?? 1;
      const existing = state.items.find(
        (i) => i.variantId === action.payload.variantId,
      );
      if (existing) {
        existing.quantity += qty;
      } else {
        state.items.push({ ...action.payload, quantity: qty });
      }
    },
    setQuantity(
      state,
      action: PayloadAction<{ variantId: string; quantity: number }>,
    ) {
      const item = state.items.find(
        (i) => i.variantId === action.payload.variantId,
      );
      if (!item) return;
      if (action.payload.quantity <= 0) {
        state.items = state.items.filter(
          (i) => i.variantId !== action.payload.variantId,
        );
      } else {
        item.quantity = action.payload.quantity;
      }
    },
    removeFromCart(state, action: PayloadAction<string>) {
      state.items = state.items.filter((i) => i.variantId !== action.payload);
    },
    clearCart(state) {
      state.items = [];
    },
    setDeliveryZone(state, action: PayloadAction<string | null>) {
      state.deliveryZone = action.payload;
    },
  },
});

export const {
  addToCart,
  setQuantity,
  removeFromCart,
  clearCart,
  setDeliveryZone,
} = cartSlice.actions;

export const selectCartItems = (state: { cart: CartState }) => state.cart.items;
export const selectDeliveryZone = (state: { cart: CartState }) =>
  state.cart.deliveryZone;
export const selectCartCount = (state: { cart: CartState }) =>
  state.cart.items.reduce((sum, i) => sum + i.quantity, 0);
export const selectCartTotal = (state: { cart: CartState }) =>
  state.cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);

export default cartSlice.reducer;
