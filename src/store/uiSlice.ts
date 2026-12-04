import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

// UI-owned state only: the toast message. Nothing about products or
// orders lives here — those are server state (TanStack Query).
// Same shape as the Diamond Shop uiSlice (Kaung's code-reading Lesson 2).
//
// The toast carries its kind so success and error alerts can look
// different: showToast is success, showErrorToast is error. The Toast
// component renders the matching icon and chip colour per kind.

export type ToastKind = "success" | "error";

export interface ToastState {
  message: string;
  kind: ToastKind;
}

interface UiState {
  toast: ToastState | null;
}

const initialState: UiState = { toast: null };

export const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    showToast(state, action: PayloadAction<string>) {
      state.toast = { message: action.payload, kind: "success" };
    },
    showErrorToast(state, action: PayloadAction<string>) {
      state.toast = { message: action.payload, kind: "error" };
    },
    clearToast(state) {
      state.toast = null;
    },
  },
});

export const { showToast, showErrorToast, clearToast } = uiSlice.actions;
export const selectToast = (state: { ui: UiState }) => state.ui.toast;
export default uiSlice.reducer;
