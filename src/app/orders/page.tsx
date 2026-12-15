"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, RotateCcw, Search, X } from "lucide-react";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type OrderStatus,
  type PaymentMethod,
} from "@/lib/constants";
import { useLanguage, type TranslateFn } from "@/lib/i18n";
import { cn, formatKs, variantPrice } from "@/lib/utils";
import type { OrderWithItems } from "@/lib/types";
import { useSession } from "@/lib/auth-client";
import { useMyOrders } from "@/hooks/useOrders";
import { useProducts } from "@/hooks/useProducts";
import { addToCart, selectCartItems } from "@/store/cartSlice";
import { showErrorToast, showToast } from "@/store/uiSlice";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  STATUS_BG_CLASS,
  STATUS_DOT_CLASS,
} from "@/components/ui/order-status-badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EASE } from "@/components/shop/motion";

/**
 * My orders (redesign 2026-12-15, demo approved "My Orders demo
 * အတိုင်း လုပ်ပေး" — DESIGN.md §29). Customer order cards in the
 * Admin Orders language (§28): one line per order (id/date, items
 * summary, payment, total, status pill), click to expand the
 * detail — status progress stepper, items + price breakdown,
 * delivery address, payment method, Reorder, and Cancel while
 * pending. The TanStack table + separate mobile card render are
 * gone: ONE responsive card instance per order, repositioned by
 * CSS only (the stale-twin lesson, §26).
 *
 * Behaviour preserved from the table version: global search (id,
 * payment, address, status, item names), date/total sorting (now
 * a compact select), pagination (10/page), reorder with live
 * stock caps, pending-only cancel with the Burmese confirm dialog,
 * EN/မြန်မာ i18n throughout. Status filter pills with counts are
 * new (from the demo).
 */

const PAGE_SIZE = 10;

/** The four journey steps shown in the expanded detail stepper.
 * Cancelled orders show a cancelled note instead. */
const STEPPER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "delivering",
  "delivered",
];

type SortKey = "newest" | "oldest" | "total-desc" | "total-asc";

/** Status pill text colours on the soft STATUS_BG_CLASS tints —
 * same mapping as Admin Orders; the label goes through t() so the
 * EN/မြန်မာ toggle applies. */
const STATUS_TEXT_CLASS: Record<OrderStatus, string> = {
  pending: "text-yellow-800",
  confirmed: "text-blue-800",
  delivering: "text-orange-800",
  delivered: "text-green-800",
  cancelled: "text-red-800",
};

const PAYMENT_LABELS: Record<string, string> = {
  cod: "COD",
  kbzpay: "KBZPay",
  wavepay: "WavePay",
};

function StatusPill({ status, t }: { status: string; t: TranslateFn }) {
  const known = status as OrderStatus;
  const isKnown = status in STATUS_BG_CLASS;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-display text-[13px] font-bold whitespace-nowrap",
        isKnown ? STATUS_BG_CLASS[known] : "bg-muted",
        isKnown ? STATUS_TEXT_CLASS[known] : "text-muted-foreground",
      )}
    >
      <span
        className={cn(
          "size-[7px] shrink-0 rounded-full",
          isKnown ? STATUS_DOT_CLASS[known] : "bg-muted-foreground",
        )}
      />
      {isKnown ? t(`status.${known}`) : status}
    </span>
  );
}

/** "15 Dec 2026 · 1:05 PM" in the customer's local timezone. */
function formatOrderDate(value: string | Date): string {
  const date = new Date(value);
  const day = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
  const time = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
  return `${day} · ${time}`;
}

function itemsSubtotal(order: OrderWithItems): number {
  return order.items.reduce((sum, it) => sum + it.priceEach * it.quantity, 0);
}

function itemsSummary(order: OrderWithItems): string {
  return order.items
    .map((it) => `${it.productName} (${it.size}, ${it.color}) ×${it.quantity}`)
    .join("  +  ");
}

/**
 * Order journey stepper: Pending → Confirmed → Delivering →
 * Delivered. Completed steps are ink with a check, the current
 * step is brand-orange with a soft ring; a delivered order shows
 * every step completed. Cancelled orders never reach here — the
 * detail shows a cancelled note instead.
 */
function StatusStepper({ status, t }: { status: string; t: TranslateFn }) {
  const current = STEPPER_STATUSES.indexOf(status as OrderStatus);
  return (
    <ol
      className="mb-5 flex"
      aria-label={t(`status.${status as OrderStatus}`)}
    >
      {STEPPER_STATUSES.map((step, i) => {
        const done = status === "delivered" || i < current;
        const isCurrent = status !== "delivered" && i === current;
        return (
          <li key={step} className="relative min-w-0 flex-1 pt-0.5 text-center">
            {i > 0 && (
              <span
                aria-hidden
                className={cn(
                  "absolute top-[13px] left-0 h-[3px] w-1/2",
                  done || isCurrent ? "bg-ink" : "bg-ink/10",
                )}
              />
            )}
            {i < STEPPER_STATUSES.length - 1 && (
              <span
                aria-hidden
                className={cn(
                  "absolute top-[13px] right-0 h-[3px] w-1/2",
                  done ? "bg-ink" : "bg-ink/10",
                )}
              />
            )}
            <span
              aria-hidden
              className={cn(
                "relative z-10 mx-auto flex size-[26px] items-center justify-center rounded-full border-[2.5px] bg-white text-[13px] font-extrabold text-muted-foreground",
                done && "border-ink bg-ink text-white",
                isCurrent &&
                  "border-brand bg-brand text-white shadow-[0_0_0_5px_var(--brand-soft)]",
                !done && !isCurrent && "border-ink/10",
              )}
            >
              {done ? <Check className="size-3.5" strokeWidth={3.5} /> : i + 1}
            </span>
            <span
              className={cn(
                "mt-[7px] block px-0.5 font-display text-[11px] leading-tight font-bold break-words text-muted-foreground sm:text-[12.5px]",
                done && "text-ink",
                isCurrent && "text-brand-deep",
              )}
            >
              {t(`status.${step}`)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** My orders — the signed-in customer's own order history, newest
 * first. Guests are sent to /login: order history is account-only
 * (the old guest track-by-phone form and /api/orders/track are
 * gone). */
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
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [sort, setSort] = useState<SortKey>("newest");
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);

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


  const statusCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of orders ?? []) {
      counts.set(o.status, (counts.get(o.status) ?? 0) + 1);
    }
    return counts;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = (orders ?? []).filter((o) => {
      if (statusFilter && o.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = [
        o.id,
        o.paymentMethod,
        PAYMENT_LABELS[o.paymentMethod] ?? "",
        o.deliveryAddress,
        ORDER_STATUS_LABELS[o.status as OrderStatus] ?? o.status,
        o.status in STATUS_BG_CLASS ? t(`status.${o.status as OrderStatus}`) : "",
        ...o.items.map((it) => it.productName),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
    const byDate = (a: OrderWithItems, b: OrderWithItems) =>
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    switch (sort) {
      case "oldest":
        return rows.sort(byDate);
      case "total-desc":
        return rows.sort((a, b) => b.totalAmount - a.totalAmount);
      case "total-asc":
        return rows.sort((a, b) => a.totalAmount - b.totalAmount);
      default:
        return rows.sort((a, b) => byDate(b, a));
    }
  }, [orders, query, statusFilter, sort, t]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pageRows = filtered.slice(
    safePage * PAGE_SIZE,
    safePage * PAGE_SIZE + PAGE_SIZE,
  );

  function resetPage() {
    setPage(0);
  }

  const header = (
    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
      <h1 className="font-display text-[28px] leading-none font-extrabold tracking-[-0.02em] sm:text-[34px]">
        {t("orders.title")}
      </h1>
      {orders && orders.length > 0 && (
        <span className="text-[13px] font-extrabold text-muted-foreground">
          {t("orders.countNote", { count: orders.length })}
          {sort === "newest" && ` · ${t("orders.sortNewest")}`}
        </span>
      )}
    </div>
  );

  const skeletons = (
    <ul className="space-y-2.5" aria-label={t("orders.loadingAria")}>
      {[0, 1, 2].map((i) => (
        <li key={i} className="rounded-2xl border border-ink/10 bg-white p-4">
          <div className="flex justify-between gap-2">
            <Skeleton className="h-5 w-40 sm:w-56" />
            <Skeleton className="h-7 w-24 rounded-full sm:w-32" />
          </div>
          <Skeleton className="mt-2 h-4 w-full max-w-72" />
          <Skeleton className="mt-3 h-4 w-2/3" />
        </li>
      ))}
    </ul>
  );

  // While the session loads — or for a guest on the way to /login —
  // show the heading + skeletons, never another customer's orders.
  if (isPending || !session?.user) {
    return (
      <div>
        {header}
        {skeletons}
      </div>
    );
  }

  function reorderButton(order: OrderWithItems) {
    const busy = reorderingId === order.id;
    return (
      <Button
        type="button"
        disabled={reorderingId !== null}
        aria-label={t("orders.reorderAria", { id: order.id.slice(0, 8) })}
        onClick={() => void handleReorder(order)}
        className="bg-ink px-5 text-white hover:bg-ink max-sm:flex-1"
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
        aria-label={t("orders.cancelAria", { id: order.id.slice(0, 8) })}
        onClick={() => setCancelTarget(order)}
        className="border-[1.5px] border-destructive bg-white text-destructive hover:bg-white max-sm:flex-1"
      >
        <X />
        {t("orders.cancel")}
      </Button>
    );
  }

  function orderDetail(order: OrderWithItems) {
    const subtotal = itemsSubtotal(order);
    // No delivery-fee column: total was snapshotted at checkout as
    // subtotal − discount + fee, so the fee is what remains.
    const deliveryFee = order.totalAmount - subtotal + order.discountAmount;
    return (
      <div className="border-t border-ink/10 bg-[#FCFBF8] p-4 sm:p-[18px]">
        {order.status === "cancelled" ? (
          <p className="mb-4 rounded-[10px] bg-red-100 px-3.5 py-2.5 text-[13.5px] leading-relaxed font-bold text-red-800">
            {t("orders.cancelledNote")}
          </p>
        ) : (
          <StatusStepper status={order.status} t={t} />
        )}
        <div className="grid gap-4 sm:gap-[22px] md:grid-cols-[1.25fr_1fr]">
          <div>
            <h3 className="mb-2.5 font-display text-sm font-bold tracking-wide text-muted-foreground uppercase">
              {t("orders.colItems")}
            </h3>
            <ul>
              {order.items.map((it) => (
                <li
                  key={it.id}
                  className="flex justify-between gap-3 border-b border-dashed border-ink/10 py-2 text-sm font-bold"
                >
                  <span>
                    {it.productName}{" "}
                    <span className="text-[13px] text-muted-foreground">
                      ({it.size}, {it.color}) × {it.quantity}
                    </span>
                  </span>
                  <span className="whitespace-nowrap">
                    {formatKs(it.priceEach * it.quantity)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="pt-1.5 text-[13.5px] font-bold text-ink/80">
              <p className="flex justify-between py-1">
                <span>{t("orders.subtotal")}</span>
                <span>{formatKs(subtotal)}</span>
              </p>
              <p className="flex justify-between py-1">
                <span>{t("orders.deliveryFee")}</span>
                <span>{deliveryFee > 0 ? formatKs(deliveryFee) : "—"}</span>
              </p>
              {order.discountAmount > 0 && (
                <p className="flex justify-between py-1">
                  <span>
                    {t("orders.discount")}
                    {order.promoCode ? ` (${order.promoCode})` : ""}
                  </span>
                  <span className="text-green-700">
                    −{formatKs(order.discountAmount)}
                  </span>
                </p>
              )}
              <p className="mt-1.5 flex justify-between border-t-[1.5px] border-ink pt-2.5 font-display text-[17px] font-extrabold text-ink">
                <span>{t("orders.colTotal")}</span>
                <span>{formatKs(order.totalAmount)}</span>
              </p>
            </div>
          </div>
          <div>
            <h3 className="mb-2.5 font-display text-sm font-bold tracking-wide text-muted-foreground uppercase">
              {t("orders.deliverTo")}
            </h3>
            <p className="text-sm leading-relaxed font-bold break-words">
              {order.deliveryAddress}
              <br />
              <span className="text-muted-foreground">
                {t("orders.payment")}
                {t(`pay.${order.paymentMethod as PaymentMethod}`)}
              </span>
            </p>
            {order.promoCode && (
              <p className="mt-2.5">
                <span className="inline-block rounded-full bg-green-100 px-3 py-1 text-[12.5px] font-extrabold text-green-800">
                  {t("orders.promoTag", { code: order.promoCode })}
                </span>
              </p>
            )}
            <p className="mt-3 text-xs break-all text-muted-foreground">
              {t("orders.orderIdLine", { id: order.id })}
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2.5 border-t border-ink/10 pt-4">
          {reorderButton(order)}
          {cancelButton(order)}
        </div>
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


  const filterChips = [
    { value: "", label: t("orders.all"), count: orders?.length ?? 0 },
  ].concat(
    ORDER_STATUSES.map((s) => ({
      value: s as string,
      label: t(`status.${s}`),
      count: statusCounts.get(s) ?? 0,
    })),
  );

  const sortOptions: { value: SortKey; label: string }[] = [
    { value: "newest", label: t("orders.sortNewest") },
    { value: "oldest", label: t("orders.sortOldest") },
    { value: "total-desc", label: t("orders.sortTotalDesc") },
    { value: "total-asc", label: t("orders.sortTotalAsc") },
  ];

  return (
    <div>
      {header}

      {isLoading && skeletons}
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
        <>
          {/* Search + status pills + sort */}
          <div className="mb-3.5 flex flex-wrap items-center gap-2.5">
            <label className="flex h-[42px] w-full min-w-0 items-center gap-2 rounded-full border-[1.5px] border-ink/10 bg-white px-4 transition-colors focus-within:border-ink sm:w-auto sm:max-w-[240px] sm:flex-1">
              <Search
                className="size-[17px] shrink-0 text-muted-foreground"
                aria-hidden
              />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  resetPage();
                }}
                placeholder={t("orders.searchPlaceholder")}
                aria-label={t("orders.searchPlaceholder")}
                className="w-full bg-transparent text-[14.5px] font-semibold outline-none placeholder:text-muted-foreground/70"
              />
            </label>
            <div
              className="order-3 flex w-full min-w-0 gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] xl:order-2 xl:w-auto xl:flex-1 [&::-webkit-scrollbar]:hidden"
              role="group"
              aria-label={t("orders.filterAria")}
            >
              {filterChips.map((chip) => {
                const active = statusFilter === chip.value;
                return (
                  <button
                    key={chip.value || "all"}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setStatusFilter(chip.value);
                      resetPage();
                    }}
                    className={cn(
                      "flex shrink-0 items-center gap-1.5 rounded-full border-[1.5px] px-3.5 py-2 font-display text-sm font-bold transition-colors",
                      active
                        ? "border-ink bg-ink text-white"
                        : "border-ink/10 bg-white hover:border-ink",
                    )}
                  >
                    {chip.label}
                    <span
                      className={cn(
                        "rounded-full px-2 py-px text-xs font-extrabold",
                        active
                          ? "bg-white/20 text-white"
                          : "bg-cream text-muted-foreground",
                      )}
                    >
                      {chip.count}
                    </span>
                  </button>
                );
              })}
            </div>
            <Select
              value={sort}
              onValueChange={(value) => {
                setSort(value as SortKey);
                resetPage();
              }}
            >
              <SelectTrigger
                aria-label={t("orders.sortAria")}
                className="order-2 flex-1 shrink-0 rounded-full bg-white sm:ml-auto sm:w-[190px] sm:flex-none xl:order-3 xl:ml-0"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {sortOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Order cards */}
          {pageRows.length === 0 ? (
            <p className="rounded-2xl border-[1.5px] border-dashed border-ink/15 bg-white px-5 py-13 text-center font-bold text-muted-foreground">
              {t("orders.noResults")}
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              <AnimatePresence initial={false}>
                {pageRows.map((order) => {
                  const open = openId === order.id;
                  const itemCount = order.items.reduce(
                    (sum, it) => sum + it.quantity,
                    0,
                  );
                  return (
                    <motion.article
                      key={order.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.35, ease: EASE }}
                      className={cn(
                        "overflow-hidden rounded-2xl border bg-white transition-[border-color,box-shadow]",
                        open
                          ? "border-ink shadow-[0_6px_24px_rgba(20,20,20,0.07)]"
                          : "border-ink/10 hover:border-ink/25",
                      )}
                    >
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => setOpenId(open ? null : order.id)}
                        className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 p-4 text-left md:grid-cols-[150px_minmax(0,1fr)_84px_112px_142px_24px] md:gap-x-3.5 md:px-[18px] md:py-[15px]"
                      >
                        <span className="col-start-1 row-start-1 min-w-0">
                          <span className="font-display text-base font-extrabold">
                            #{order.id.slice(0, 8)}
                          </span>
                          <span className="block text-[12.5px] font-bold text-muted-foreground">
                            {formatOrderDate(order.createdAt)}
                          </span>
                        </span>
                        <span className="col-start-1 row-start-2 min-w-0 md:col-start-2 md:row-start-1">
                          <span className="block truncate text-[13.5px] font-semibold text-ink/80">
                            {itemsSummary(order)}
                          </span>
                        </span>
                        <span className="col-start-1 row-start-3 text-xs font-extrabold tracking-wide text-muted-foreground uppercase md:col-start-3 md:row-start-1">
                          {PAYMENT_LABELS[order.paymentMethod] ??
                            order.paymentMethod}
                        </span>
                        <span className="col-start-2 row-start-2 text-right font-display text-base font-extrabold whitespace-nowrap md:col-start-4 md:row-start-1 md:text-[17px]">
                          {formatKs(order.totalAmount)}
                          <span className="block font-sans text-[11px] font-extrabold text-muted-foreground">
                            {t(
                              itemCount === 1
                                ? "orders.itemCountOne"
                                : "orders.itemCountMany",
                              { count: itemCount },
                            )}
                          </span>
                        </span>
                        <span className="col-start-2 row-start-1 justify-self-end md:col-start-5 md:row-start-1 md:justify-self-start">
                          <StatusPill status={order.status} t={t} />
                        </span>
                        <ChevronDown
                          aria-hidden
                          className={cn(
                            "col-start-2 row-start-3 size-5 justify-self-end text-muted-foreground transition-transform duration-300 md:col-start-6 md:row-start-1",
                            open && "rotate-180",
                          )}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {open && (
                          <motion.div
                            key="detail"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.35, ease: EASE }}
                            className="overflow-hidden"
                          >
                            {orderDetail(order)}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.article>
                  );
                })}
              </AnimatePresence>
            </div>
          )}

          {/* Pagination */}
          {filtered.length > PAGE_SIZE && (
            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="text-[13px] font-bold text-muted-foreground">
                {t("orders.pageRange", {
                  from: safePage * PAGE_SIZE + 1,
                  to: Math.min(filtered.length, safePage * PAGE_SIZE + PAGE_SIZE),
                  total: filtered.length,
                })}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={safePage === 0}
                  onClick={() => setPage(safePage - 1)}
                >
                  {t("orders.prevPage")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={safePage >= pageCount - 1}
                  onClick={() => setPage(safePage + 1)}
                >
                  {t("orders.nextPage")}
                </Button>
              </div>
            </div>
          )}
        </>
      )}
      {cancelDialog()}
    </div>
  );
}
