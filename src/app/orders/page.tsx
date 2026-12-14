"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { useQueryClient } from "@tanstack/react-query";
import { RotateCcw, X } from "lucide-react";
import {
  type ColumnDef,
  type FilterFn,
  type Row,
} from "@tanstack/react-table";
import {
  ORDER_STATUS_LABELS,
  type OrderStatus,
  type PaymentMethod,
} from "@/lib/constants";
import { useLanguage, type TranslateFn } from "@/lib/i18n";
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
import { Badge } from "@/components/ui/badge";

/** Status badge colours — same mapping as ui/order-status-badge
 * (DESIGN.md §13), rendered locally here so the label can go
 * through t() for the EN/မြန်မာ toggle. Admin keeps the shared
 * component (English). */
const STATUS_BADGE_CLASS: Record<OrderStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-blue-100 text-blue-800",
  delivering: "bg-orange-100 text-orange-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

function StatusBadge({ status, t }: { status: string; t: TranslateFn }) {
  const known = status in STATUS_BADGE_CLASS;
  return (
    <Badge
      className={
        known
          ? STATUS_BADGE_CLASS[status as OrderStatus]
          : "bg-muted text-muted-foreground"
      }
    >
      {known ? t(`status.${status as OrderStatus}`) : status}
    </Badge>
  );
}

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
  const { t } = useLanguage();
  const router = useRouter();
  const dispatch = useDispatch();
  const cartItems = useSelector(selectCartItems);
  const { data: session, isPending } = useSession();
  const { data: orders, isLoading, error } = useMyOrders();
  // Current catalogue for reorder stock checks — refetched on every
  // reorder tap, so the cap below uses live stock, not a stale list.
  const { refetch: refetchProducts } = useProducts();
  const queryClient = useQueryClient();
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  // Order waiting on the cancel confirmation dialog (null = closed),
  // and whether the cancel request is in flight.
  const [cancelTarget, setCancelTarget] = useState<OrderWithItems | null>(
    null,
  );
  const [cancelling, setCancelling] = useState(false);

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
            showErrorToast(t("toast.reorderStockCheckFailed")),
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
                ? t("toast.reorderCartFull")
                : t("toast.reorderNothing"),
            ),
          );
          return;
        }
        const parts = [
          t(
            addedUnits === 1
              ? "toast.reorderAddedOne"
              : "toast.reorderAddedMany",
            { count: addedUnits },
          ),
        ];
        if (capped > 0) {
          parts.push(
            t(
              capped === 1
                ? "toast.reorderCappedOne"
                : "toast.reorderCappedMany",
              { count: capped },
            ),
          );
        }
        if (skipped > 0) {
          parts.push(
            t(
              skipped === 1
                ? "toast.reorderSkippedOne"
                : "toast.reorderSkippedMany",
              { count: skipped },
            ),
          );
        }
        dispatch(showToast(parts.join(" · ")));
        router.push("/cart");
      } finally {
        setReorderingId(null);
      }
    },
    [cartItems, dispatch, refetchProducts, reorderingId, router, t],
  );

  /**
   * Cancel (batch 2): only pending orders show the button, and the
   * server re-checks — its WHERE status = 'pending' claim is the
   * race guard if the shop confirms in the same moment. A server
   * refusal (409 already confirmed) closes the dialog and refreshes
   * the list so the new status shows; a network failure keeps the
   * dialog open so the customer can retry.
   */
  const handleCancel = useCallback(async () => {
    if (!cancelTarget || cancelling) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/orders/${cancelTarget.id}/cancel`, {
        method: "POST",
      });
      const json = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      setCancelTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["my-orders"] });
      if (!res.ok) {
        dispatch(
          showErrorToast(
            json?.error ??
              "အော်ဒါ ဖျက်သိမ်းခြင်း မအောင်မြင်ပါ။ ထပ်ကြိုးစားပေးပါ။",
          ),
        );
        return;
      }
      dispatch(showToast(t("toast.orderCancelled")));
    } catch {
      dispatch(
        showErrorToast(
          "အော်ဒါ ဖျက်သိမ်းခြင်း မအောင်မြင်ပါ။ ထပ်ကြိုးစားပေးပါ။",
        ),
      );
    } finally {
      setCancelling(false);
    }
  }, [cancelTarget, cancelling, dispatch, queryClient, t]);

  // Cancel dialog: Esc closes it (never mid-request), and the page
  // behind it does not scroll — same pattern as QuickAddModal.
  useEffect(() => {
    if (!cancelTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !cancelling) setCancelTarget(null);
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [cancelTarget, cancelling]);

  const columns = useMemo<ColumnDef<OrderWithItems, unknown>[]>(
    () => [
      {
        id: "order",
        header: t("orders.colOrder"),
        accessorFn: (o) => o.id,
        enableSorting: false,
        cell: ({ row }) => (
          <span className="font-bold">#{row.original.id.slice(0, 8)}</span>
        ),
      },
      {
        id: "date",
        header: sortableHeader<OrderWithItems>(t("orders.colDate")),
        accessorFn: (o) => new Date(o.createdAt).getTime(),
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {new Date(row.original.createdAt).toLocaleString()}
          </span>
        ),
      },
      {
        id: "items",
        header: t("orders.colItems"),
        accessorFn: (o) =>
          o.items.map((it) => it.productName).join(", "),
        enableSorting: false,
        cell: ({ row }) => itemLines(row.original),
      },
      {
        accessorKey: "totalAmount",
        header: sortableHeader<OrderWithItems>(t("orders.colTotal")),
        meta: { align: "right" },
        cell: ({ row }) => (
          <span className="font-display font-extrabold">
            {formatKs(row.original.totalAmount)}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: t("orders.colStatus"),
        enableSorting: false,
        cell: ({ row }) => <StatusBadge status={row.original.status} t={t} />,
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        // Action column: never in the Columns show/hide menu.
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-2">
            {reorderButton(row.original)}
            {cancelButton(row.original)}
          </div>
        ),
      },
    ],
    // reorderButton reads reorderingId + handleReorder, so the column
    // definitions must refresh when either changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [handleReorder, reorderingId, t],
  );

  // While the session loads — or for a guest on the way to /login —
  // show the heading + skeletons, never another customer's orders.
  if (isPending || !session?.user) {
    return (
      <div>
        <h1 className="mb-4 font-serif text-2xl font-semibold">
          {t("orders.title")}
        </h1>
        <ul className="space-y-4" aria-label={t("orders.loadingAria")}>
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
        aria-label={t("orders.reorderAria", { id: order.id.slice(0, 8) })}
        onClick={() => void handleReorder(order)}
        className="border-[1.5px] border-ink"
      >
        <RotateCcw />
        {busy ? t("orders.adding") : t("orders.reorder")}
      </Button>
    );
  }

  /** Cancel is offered only while the order is pending — once the
   * shop confirms it, cancelling is the admin's call. Opens the
   * Burmese confirmation dialog; nothing is sent yet. */
  function cancelButton(order: OrderWithItems) {
    if (order.status !== "pending") return null;
    return (
      <Button
        type="button"
        variant="secondary"
        size="sm"
        aria-label={t("orders.cancelAria", { id: order.id.slice(0, 8) })}
        onClick={() => setCancelTarget(order)}
        className="border-[1.5px] border-ink text-destructive"
      >
        <X />
        {t("orders.cancel")}
      </Button>
    );
  }

  /** Promo discount line (batch 2), shown only when a code actually
   * took money off — the total already includes it. */
  function promoLine(order: OrderWithItems) {
    if (order.discountAmount <= 0) return null;
    return (
      <p className="text-sm">
        <span className="font-bold">
          {t("orders.promoLine", {
            code: order.promoCode ? ` ${order.promoCode}` : "",
          })}
        </span>
        <span className="font-display font-bold text-brand">
          −{formatKs(order.discountAmount)}
        </span>
      </p>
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
          <span className="font-bold">{t("orders.deliverTo")}</span>
          {order.deliveryAddress}
        </p>
        <p>
          <span className="font-bold">{t("orders.payment")}</span>
          {t(`pay.${order.paymentMethod as PaymentMethod}`)}
        </p>
        {promoLine(order)}
        <p className="break-all text-muted-foreground">
          {t("orders.orderIdLine", { id: order.id })}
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
            {t("orders.mobileTitle", {
              id: o.id.slice(0, 8),
              total: formatKs(o.totalAmount),
            })}
          </p>
          <StatusBadge status={o.status} t={t} />
        </div>
        <p className="mt-1 break-words text-sm text-muted-foreground">
          {new Date(o.createdAt).toLocaleString()} ·{" "}
          {t(`pay.${o.paymentMethod as PaymentMethod}`)} ·{" "}
          {o.deliveryAddress}
        </p>
        <div className="mt-2">{itemLines(o)}</div>
        {o.discountAmount > 0 && <div className="mt-1">{promoLine(o)}</div>}
        <div className="mt-3 flex flex-wrap gap-2">
          {reorderButton(o)}
          {cancelButton(o)}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-expanded={row.getIsExpanded()}
            onClick={() => row.toggleExpanded()}
          >
            {row.getIsExpanded() ? t("orders.hideDetails") : t("orders.details")}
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

  /**
   * Cancel confirmation, in Burmese — this is the money moment, so
   * it must be understood, not skimmed. Prepaid orders get the
   * manual-refund note with the shop contact (DESIGN.md §22 footer);
   * no refund timing is promised. Portal to document.body like
   * QuickAddModal: <main>'s entrance transform would otherwise
   * become the containing block for position:fixed.
   */
  function cancelDialog() {
    if (!cancelTarget) return null;
    const order = cancelTarget;
    const prepaid =
      order.paymentMethod === "kbzpay" || order.paymentMethod === "wavepay";
    const close = () => {
      if (!cancelling) setCancelTarget(null);
    };
    return createPortal(
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-4 sm:items-center"
        role="alertdialog"
        aria-modal="true"
        aria-label={t("cancel.aria")}
        onClick={close}
      >
        <div
          className="quick-add-enter w-full max-w-md rounded bg-surface p-5 shadow-xl"
          onClick={(e) => e.stopPropagation()}
        >
          <h2 className="font-sans text-lg font-extrabold">
            {t("cancel.title")}
          </h2>
          <p className="mt-2 text-sm text-ink-soft">
            {t("cancel.body", {
              id: order.id.slice(0, 8),
              total: formatKs(order.totalAmount),
            })}
          </p>
          {prepaid && (
            <p className="mt-2 text-sm text-ink-soft">
              {t("cancel.prepaidNote")}
            </p>
          )}
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={cancelling}
              onClick={close}
              className="border-[1.5px] border-ink"
            >
              {t("cancel.keep")}
            </Button>
            <Button
              type="button"
              disabled={cancelling}
              onClick={() => void handleCancel()}
              className="bg-destructive text-white hover:bg-destructive"
            >
              {cancelling ? t("cancel.cancelling") : t("cancel.confirm")}
            </Button>
          </div>
        </div>
      </div>,
      document.body,
    );
  }

  return (
    <div>
      <h1 className="mb-4 font-serif text-2xl font-semibold">
        {t("orders.title")}
      </h1>

      {isLoading && (
        <ul className="space-y-4" aria-label={t("orders.loadingAria")}>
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
      {error && (
        <p className="text-sm font-bold text-destructive">
          {t("orders.loadFailed")}
        </p>
      )}
      {orders && orders.length === 0 && (
        <div className="py-8 text-center">
          <p className="text-muted-foreground">{t("orders.empty")}</p>
          <Button asChild className="mt-4">
            <Link href="/">{t("common.continueShopping")}</Link>
          </Button>
        </div>
      )}
      {orders && orders.length > 0 && (
        <DataTable
          columns={columns}
          data={orders}
          searchPlaceholder={t("orders.searchPlaceholder")}
          emptyMessage={t("orders.noResults")}
          globalFilterFn={myOrdersFilterFn}
          renderExpandedRow={(row) => orderDetail(row.original)}
          renderMobileCard={mobileCard}
        />
      )}
      {cancelDialog()}
    </div>
  );
}
