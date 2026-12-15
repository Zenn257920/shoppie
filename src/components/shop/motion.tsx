"use client";

/**
 * Shared motion primitives (DESIGN.md §27 — Framer Motion, approved
 * demo 2026-12-15). One easing curve everywhere, matching the demo:
 * cubic-bezier(0.22, 1, 0.36, 1), 0.4–0.7s, 12–24px travel, no
 * bounce except the toast / cart-badge soft spring. Transform and
 * opacity only, so nothing shifts layout while it animates.
 *
 * Reduced motion is handled once at the root: Providers wraps the
 * app in <MotionConfig reducedMotion="user">, which drops transform
 * animations for prefers-reduced-motion users (opacity fades stay).
 */

import { motion } from "framer-motion";
import type { ReactNode } from "react";

/** The demo's ease-out curve, as a Framer cubic-bezier tuple. */
export const EASE = [0.22, 1, 0.36, 1] as const;

/** Soft spring for the toast and cart badge only. */
export const SOFT_SPRING = {
  type: "spring",
  stiffness: 420,
  damping: 26,
  mass: 0.9,
} as const;

/**
 * Scroll reveal: fade + rise 16px the first time the block enters
 * the viewport. `delay` staggers siblings (cards, tiles, columns).
 * The wrapper is a plain div — pass sizing classes through so grid
 * children keep their height (e.g. className="h-full" for cards).
 */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 16,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.55, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}
