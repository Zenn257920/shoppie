import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";

/**
 * Order status badge — one consistent colour mapping everywhere
 * (DESIGN.md §13): pending = lemon, confirmed = blueberry,
 * delivering = apricot, delivered = pistachio, cancelled = muted.
 */
const STATUS_BADGE_CLASS: Record<OrderStatus, string> = {
  pending: "bg-lemon text-ink",
  confirmed: "bg-blueberry text-ink",
  delivering: "bg-apricot text-ink",
  delivered: "bg-pistachio text-ink",
  cancelled: "bg-muted text-muted-foreground",
};

/** Background only — for the admin status Select trigger (closed pill)
 * and the coloured dot in its menu items. */
export const STATUS_BG_CLASS: Record<OrderStatus, string> = {
  pending: "bg-lemon",
  confirmed: "bg-blueberry",
  delivering: "bg-apricot",
  delivered: "bg-pistachio",
  cancelled: "bg-muted",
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
