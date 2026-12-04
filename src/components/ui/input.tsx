import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * shadcn/ui Input, Shoppie version (written by hand — no CLI add needed:
 * the stock shadcn input is pure Tailwind + cn, no extra dependency).
 * Restyled per DESIGN.md §7: pill shape, white background, soft warm
 * border, ink focus ring. Never rounded-md, never grey.
 */
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-11 w-full rounded-full border border-input bg-white px-4 py-2 text-sm text-ink shadow-none outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
