import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";

/**
 * Order status badge — one consistent colour mapping everywhere
 * (DESIGN.md §13, Kaung's call 2026-12-04): pending = yellow,
 * confirmed = blue, delivering = orange, delivered = green,
 * cancelled = red. Soft -100 tints for pills, solid dots in the menu.
 */
const STATUS_BADGE_CLASS: Record<OrderStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-blue-100 text-blue-800",
  delivering: "bg-orange-100 text-orange-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

/** Background only — for the admin status Select trigger (closed pill).
 * Soft tints, same hues as the badge. */
export const STATUS_BG_CLASS: Record<OrderStatus, string> = {
  pending: "bg-yellow-100",
  confirmed: "bg-blue-100",
  delivering: "bg-orange-100",
  delivered: "bg-green-100",
  cancelled: "bg-red-100",
};

/** Solid dot colour — for the coloured dot in the Select menu items.
 * Saturated so each status reads clearly at small size. */
export const STATUS_DOT_CLASS: Record<OrderStatus, string> = {
  pending: "bg-yellow-400",
  confirmed: "bg-blue-500",
  delivering: "bg-orange-500",
  delivered: "bg-green-500",
  cancelled: "bg-red-500",
};

export function OrderStatusBadge({ status }: { status: string }) {
  const label =
    ORDER_STATUS_LABELS[status as OrderStatus] ?? status;
  return (
    <Badge className={STATUS_BADGE_CLASS[status as OrderStatus] ?? "bg-muted text-muted-foreground"}>
      {label}
    </Badge>
  );
}
