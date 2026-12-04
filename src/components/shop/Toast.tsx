"use client";

import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { clearToast, selectToast } from "@/store/uiSlice";

/**
 * Toast: a short message at the bottom of the screen that dismisses
 * itself after 2.5s (same pattern as the Diamond Shop Toast.tsx —
 * useEffect + setTimeout + clearTimeout so a new toast resets the timer).
 */
export function Toast() {
  const toast = useSelector(selectToast);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => dispatch(clearToast()), 2500);
    return () => clearTimeout(timer);
  }, [toast, dispatch]);

  if (!toast) return null;
  return (
    // max-w keeps a long message (e.g. a full API error) inside a 360px
    // viewport instead of overflowing sideways.
    <div className="fixed bottom-4 left-1/2 z-50 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-center text-sm text-cream">
      {toast}
    </div>
  );
}
