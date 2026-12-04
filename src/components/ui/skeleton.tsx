import { cn } from "@/lib/utils";

/**
 * shadcn/ui Skeleton, Shoppie version (written by hand — no CLI add
 * needed: the stock shadcn skeleton is pure Tailwind + cn, no extra
 * dependency). Restyled per DESIGN.md §13: warm ink-tinted pulse on
 * cream, never grey.
 */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-xl bg-ink/10", className)}
      {...props}
    />
  );
}

export { Skeleton };
