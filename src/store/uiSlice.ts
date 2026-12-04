import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

// UI-owned state only: the toast message. Nothing about products or
// orders lives here — those are server state (TanStack Query).
// Same shape as the Diamond Shop uiSlice (Kaung's code-reading Lesson 2).

interface UiState {
  toast: string | null;
}

const initialState: UiState = { toast: null };

export const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    showToast(state, action: PayloadAction<string>) {
      state.toast = action.payload;
    },
    clearToast(state) {
      state.toast = null;
    },
  },
});

export const { showToast, clearToast } = uiSlice.actions;
export const selectToast = (state: { ui: UiState }) => state.ui.toast;
export default uiSlice.reducer;
