"use client";

import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { SOFT_SPRING } from "./motion";
import { clearToast, selectToast } from "@/store/uiSlice";
import { cn } from "@/lib/utils";

/**
 * Toast: a white pill alert card at the top center of the screen that
 * dismisses itself after 2.5s (same pattern as the Diamond Shop
 * Toast.tsx — useEffect + setTimeout + clearTimeout so a new toast
 * resets the timer).
 *
 * Success shows a pistachio chip with a check; error shows a
 * strawberry chip with an alert icon. Entrance/exit is a soft-spring
 * drop from the top (DESIGN.md §27); the -50% centering rides in the
 * motion x value so Framer's transform never fights the centering.
 */
export function Toast() {
  const toast = useSelector(selectToast);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => dispatch(clearToast()), 2500);
    return () => clearTimeout(timer);
  }, [toast, dispatch]);

  const isError = toast?.kind === "error";
  return (
    <AnimatePresence>
      {toast && (
        // max-w keeps a long message (e.g. a full API error) inside a
        // 360px viewport instead of overflowing sideways.
        <motion.div
          key={`${toast.kind}:${toast.message}`}
          role="status"
          initial={{ opacity: 0, x: "-50%", y: -18, scale: 0.96 }}
          animate={{ opacity: 1, x: "-50%", y: 0, scale: 1 }}
          exit={{ opacity: 0, x: "-50%", y: -12, scale: 0.97 }}
          transition={SOFT_SPRING}
          className="fixed top-4 left-1/2 z-50 max-w-[calc(100vw-2rem)]"
        >
      <div className="flex items-center gap-2.5 rounded-full bg-white px-3 py-2 shadow-[0_8px_24px_rgba(23,20,15,0.14)] ring-1 ring-border">
        <span
          className={cn(
            "flex size-6 shrink-0 items-center justify-center rounded-full",
            isError ? "bg-strawberry" : "bg-pistachio",
          )}
        >
          {isError ? (
            <CircleAlert className="size-4 text-destructive" />
          ) : (
            <CheckCircle2 className="size-4 text-ink" />
          )}
        </span>
          <p className="text-sm font-bold text-ink">{toast.message}</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
