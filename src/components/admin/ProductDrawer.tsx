"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Slide-over drawer for the admin product add/edit form (approved demo,
 * Kaung 2026-12-14: "ကြိုက်တယ်"). Desktop: 560px panel from the right
 * with the list dimmed behind it. Mobile: full-screen sheet. The
 * responsive switch is CSS only — exactly ONE form instance is ever
 * mounted inside (the old inline edit form existed twice, desktop +
 * mobile containers, and the stale twin overwrote photo saves).
 *
 * Close paths: X button, overlay tap, Escape. The caller guards the
 * close (unsaved-changes confirm lives in ProductFormFields), so
 * onClose here means "the user asked to close".
 */
export function ProductDrawer({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  // Mount closed, then flip open next frame so the slide transition runs.
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className={`absolute inset-0 h-full w-full cursor-default bg-ink/45 transition-opacity duration-200 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />
      <div
        className={`absolute top-0 right-0 flex h-dvh w-full flex-col bg-cream shadow-[-12px_0_32px_rgba(0,0,0,0.18)] transition-transform duration-300 ease-out sm:w-[560px] ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-ink/10 bg-white px-4 py-3.5">
          <div className="min-w-0">
            <h2 className="truncate font-display text-xl font-extrabold tracking-[-0.02em]">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[13px] font-semibold text-muted-foreground">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink/10 bg-white text-base leading-none text-ink transition-colors hover:border-ink/25"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
