"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { RotateCcw } from "lucide-react";
import {
  type ColumnDef,
  type FilterFn,
  type Row,
} from "@tanstack/react-table";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/constants";
import { formatKs, variantPrice } from "@/lib/utils";
import type { OrderWithItems } from "@/lib/types";
import { useSession } from "@/lib/auth-client";
import { useMyOrders } from "@/hooks/useOrders";
import { useProducts } from "@/hooks/useProducts";
import { addToCart, selectCartItems } from "@/store/cartSlice";
import { showErrorToast, showToast } from "@/store/uiSlice";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DataTable,
  sortableHeader,
} from "@/components/ui/data-table";
import { OrderStatusBadge } from "@/components/ui/order-status-badge";

/** Global search: order id, product names, payment method, status. */
const myOrdersFilterFn: FilterFn<OrderWithItems> = (row, _columnId, query) => {
  const o = row.original;
  const haystack = [
    o.id,
    o.paymentMethod,
    o.deliveryAddress,
    ORDER_STATUS_LABELS[o.status as OrderStatus] ?? o.status,
    ...o.items.map((it) => it.productName),
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(String(query).toLowerCase());
};

/** My orders — the signed-in customer's own order history, newest
 * first. Guests are sent to /login: order history is account-only now
 * (the old guest track-by-phone form and /api/orders/track are gone).
 *
 * TanStack Table (DESIGN.md §16): sortable Date + Total, global
 * search, pagination, row expansion for delivery + payment detail.
 * Mobile cards are the same table rows — search and sort apply on
 * mobile too. */
export default function OrdersPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const cartItems = useSelector(selectCartItems);
  const { data: session, isPending } = useSession();
  const { data: orders, isLoading, error } = useMyOrders();
  // Current catalogue for reorder stock checks — refetched on every
  // reorder tap, so the cap below uses live stock, not a stale list.
  const { refetch: refetchProducts } = useProducts();
  const [reorderingId, setReorderingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isPending && !session?.user) router.push("/login?next=/orders");
  }, [isPending, session, router]);

  /**
   * Reorder: add this order's items back to the cart at today's
   * prices. Each line is checked against the CURRENT catalogue —
   * a variant that no longer exists (deleted, so its order line's
   * variantId is null or unknown) or is out of stock is skipped,
   * and the quantity is capped so the cart never holds more of a
   * variant than its available stock (what is already in the cart
   * counts towards the cap). The toast summarises added / capped /
   * skipped; when at least one item landed, go to the cart so the
   * customer can check out — when nothing could be added, stay here.
   */
  const handleReorder = useCallback(
    async (order: OrderWithItems) => {
      if (reorderingId) return;
      setReorderingId(order.id);
      try {
        const { data: products, error: productsError } =
          await refetchProducts();
        if (productsError || !products) {
          dispatch(
            showErrorToast("Could not check current stock — please try again"),
          );
          return;
        }

        // One entry per variant (an order could in principle hold the
        // same variant on two lines), quantities summed.
        const wanted = new Map<string, number>();
        // Toast counts are units throughout: added / capped shortfall
        // / skipped, so the three numbers add up to the order's units.
        let skipped = 0;
        for (const item of order.items) {
          if (!item.variantId) {
            skipped += item.quantity;
            continue;
          }
          wanted.set(
            item.variantId,
            (wanted.get(item.variantId) ?? 0) + item.quantity,
          );
        }

        let addedUnits = 0;
        let capped = 0;
        for (const [variantId, quantity] of wanted) {
          const product = products.find((p) =>
            p.variants.some((v) => v.id === variantId),
          );
          const variant = product?.variants.find((v) => v.id === variantId);
          if (!product || !variant || variant.stock <= 0) {
            skipped += quantity;
            continue;
          }
          const alreadyInCart =
            cartItems.find((i) => i.variantId === variantId)?.quantity ?? 0;
          const addable = Math.min(
            quantity,
            variant.stock - alreadyInCart,
          );
          if (addable <= 0) {
            // The cart already holds every unit in stock — that is
            // the cap biting, not an unavailable item.
            capped += quantity;
            continue;
          }
          if (addable < quantity) capped += quantity - addable;
          dispatch(
            addToCart({
              variantId: variant.id,
              productId: product.id,
              productName: product.name,
              size: variant.size,
              color: variant.color,
              price: variantPrice(product, variant),
              imageUrl: variant.imageUrl ?? product.imageUrl,
              quantity: addable,
            }),
          );
          addedUnits += addable;
        }

        if (addedUnits === 0) {
          dispatch(
            showErrorToast(
              skipped === 0 && capped > 0
                ? "Your cart already holds all available stock for these items"
                : "Nothing could be added — these items are out of stock or no longer available",
            ),
          );
          return;
        }
        const parts = [
          `${addedUnits} item${addedUnits === 1 ? "" : "s"} added to cart`,
        ];
        if (capped > 0) {
          parts.push(
            `${capped} item${capped === 1 ? "" : "s"} capped at available stock`,
          );
        }
        if (skipped > 0) {
          parts.push(
            `${skipped} item${skipped === 1 ? "" : "s"} unavailable and skipped`,
          );
        }
        dispatch(showToast(parts.join(" · ")));
        router.push("/cart");
      } finally {
        setReorderingId(null);
      }
    },
    [cartItems, dispatch, refetchProducts, reorderingId, router],
  );

  const columns = useMemo<ColumnDef<OrderWithItems, unknown>[]>(
    () => [
      {
        id: "order",
        header: "Order",
        accessorFn: (o) => o.id,
        enableSorting: false,
        cell: ({ row }) => (
          <span className="font-bold">#{row.original.id.slice(0, 8)}</span>
        ),
      },
      {
        id: "date",
        header: sortableHeader<OrderWithItems>("Date"),
        accessorFn: (o) => new Date(o.createdAt).getTime(),
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {new Date(row.original.createdAt).toLocaleString()}
          </span>
        ),
      },
      {
        id: "items",
        header: "Items",
        accessorFn: (o) =>
          o.items.map((it) => it.productName).join(", "),
        enableSorting: false,
        cell: ({ row }) => itemLines(row.original),
      },
      {
        accessorKey: "totalAmount",
        header: sortableHeader<OrderWithItems>("Total"),
        meta: { align: "right" },
        cell: ({ row }) => (
          <span className="font-display font-extrabold">
            {formatKs(row.original.totalAmount)}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        enableSorting: false,
        cell: ({ row }) => <OrderStatusBadge status={row.original.status} />,
      },
      {
        id: "reorder",
        header: "",
        enableSorting: false,
        // Action column: never in the Columns show/hide menu.
        enableHiding: false,
        cell: ({ row }) => reorderButton(row.original),
      },
    ],
    // reorderButton reads reorderingId + handleReorder, so the column
    // definitions must refresh when either changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [handleReorder, reorderingId],
  );

  // While the session loads — or for a guest on the way to /login —
  // show the heading + skeletons, never another customer's orders.
  if (isPending || !session?.user) {
    return (
      <div>
        <h1 className="mb-4 font-serif text-2xl font-semibold">
          My orders
        </h1>
        <ul className="space-y-4" aria-label="Loading orders">
          {[0, 1].map((i) => (
            <li key={i} className="rounded border border-ink/10 bg-surface p-4">
              <div className="flex justify-between gap-2">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
              <Skeleton className="mt-2 h-4 w-64" />
              <Skeleton className="mt-3 h-4 w-3/4" />
            </li>
          ))}
        </ul>
      </div>
    );
  }

  function reorderButton(order: OrderWithItems) {
    const busy = reorderingId === order.id;
    return (
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={reorderingId !== null}
        aria-label={`Reorder order ${order.id.slice(0, 8)}`}
        onClick={() => void handleReorder(order)}
        className="border-[1.5px] border-ink"
      >
        <RotateCcw />
        {busy ? "Adding…" : "Reorder"}
      </Button>
    );
  }

  function itemLines(order: OrderWithItems) {
    return (
      <ul className="space-y-1 text-sm">
        {order.items.map((it) => (
          <li key={it.id}>
            {it.productName} ({it.size}, {it.color}) × {it.quantity} —{" "}
            {formatKs(it.priceEach * it.quantity)}
          </li>
        ))}
      </ul>
    );
  }

  function orderDetail(order: OrderWithItems) {
    return (
      <div className="space-y-1 text-sm">
        <p>
          <span className="font-bold">Deliver to: </span>
          {order.deliveryAddress}
        </p>
        <p>
          <span className="font-bold">Payment: </span>
          {order.paymentMethod}
        </p>
        <p className="break-all text-muted-foreground">
          Order {order.id}
        </p>
      </div>
    );
  }

  function mobileCard(row: Row<OrderWithItems>) {
    const o = row.original;
    return (
      <div className="rounded border border-ink/10 bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-bold">
            Order {o.id.slice(0, 8)} · {formatKs(o.totalAmount)}
          </p>
          <OrderStatusBadge status={o.status} />
        </div>
        <p className="mt-1 break-words text-sm text-muted-foreground">
          {new Date(o.createdAt).toLocaleString()} · {o.paymentMethod} ·{" "}
          {o.deliveryAddress}
        </p>
        <div className="mt-2">{itemLines(o)}</div>
        <div className="mt-3 flex flex-wrap gap-2">
          {reorderButton(o)}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-expanded={row.getIsExpanded()}
            onClick={() => row.toggleExpanded()}
          >
            {row.getIsExpanded() ? "Hide details" : "Details"}
          </Button>
        </div>
        {row.getIsExpanded() && (
          <div className="mt-3 border-t border-ink/10 pt-3">
            {orderDetail(o)}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-4 font-serif text-2xl font-semibold">
        My orders
      </h1>

      {isLoading && (
        <ul className="space-y-4" aria-label="Loading orders">
          {[0, 1].map((i) => (
            <li key={i} className="rounded border border-ink/10 bg-surface p-4">
              <div className="flex justify-between gap-2">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
              <Skeleton className="mt-2 h-4 w-64" />
              <Skeleton className="mt-3 h-4 w-3/4" />
            </li>
          ))}
        </ul>
      )}
      {error && <p className="text-sm font-bold text-destructive">Could not load orders.</p>}
      {orders && orders.length === 0 && (
        <div className="py-8 text-center">
          <p className="text-muted-foreground">
            You haven&apos;t placed any orders yet.
          </p>
          <Button asChild className="mt-4">
            <Link href="/">Continue shopping</Link>
          </Button>
        </div>
      )}
      {orders && orders.length > 0 && (
        <DataTable
          columns={columns}
          data={orders}
          searchPlaceholder="Search orders…"
          globalFilterFn={myOrdersFilterFn}
          renderExpandedRow={(row) => orderDetail(row.original)}
          renderMobileCard={mobileCard}
        />
      )}
    </div>
  );
}
