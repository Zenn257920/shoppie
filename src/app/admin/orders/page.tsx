"use client";

import { useCallback, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ReceiptText, Search } from "lucide-react";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from "@/lib/constants";
import { cn, formatKs } from "@/lib/utils";
import type { OrderWithItems } from "@/lib/types";
import { useAdminOrders } from "@/hooks/useOrders";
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
 * Admin orders (redesign 2026-12-15, demo approved "လုပ်" —
 * DESIGN.md §28). Order card rows instead of the cramped TanStack
 * table: one line per order (id/date, customer, items summary,
 * total, status pill), click to expand the full detail with the
 * price breakdown, payment proof and segmented status buttons.
 * The DataTable dual-render (desktop table + mobile cards) is gone —
 * one responsive card instance per order, repositioned by CSS only
 * (the stale-twin lesson, §26).
 *
 * Behaviour preserved from the table version: global search (id,
 * customer, phone, address, payment, status, item names), status
 * filter, date/total sorting (now a compact select), pagination
 * (10/page), expandable detail, private payment-proof link, and
 * the status change PATCH + refetch + toast (stock follows the
 * status via src/lib/order-stock.ts). The Columns selector is
 * dropped — there are no columns any more. Every status stays
 * selectable from every status, with no confirm step, exactly as
 * the old dropdown behaved.
 */

const PAGE_SIZE = 10;

type SortKey = "newest" | "oldest" | "total-desc" | "total-asc";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "total-desc", label: "Total: high to low" },
  { value: "total-asc", label: "Total: low to high" },
];

/** Status pill text colours on the soft STATUS_BG_CLASS tints. */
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

/** Link to a proof: the private /api/proofs/[id] route for new
 * orders (owner/admin only — the file has no public URL); the old
 * public URL for legacy rows until they are migrated
 * (docs/proof-migration-plan.md). */
function proofHref(order: OrderWithItems): string | null {
  if (order.paymentProofId) return `/api/proofs/${order.paymentProofId}`;
  return order.paymentProofUrl ?? null;
}

/** "15 Dec 2026 · 11:31 AM" in the admin's local timezone. */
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

/** Calendar day in Yangon, for the Today revenue chip (same basis
 * as the dashboard sales chart: non-cancelled, totals incl.
 * delivery fee, Yangon dates). */
function yangonDay(value: string | Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Yangon",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

function itemsSubtotal(order: OrderWithItems): number {
  return order.items.reduce((sum, it) => sum + it.priceEach * it.quantity, 0);
}

function itemsSummary(order: OrderWithItems): string {
  return order.items
    .map((it) => `${it.productName} (${it.size}, ${it.color}) ×${it.quantity}`)
    .join("  +  ");
}

function StatusPill({ status }: { status: string }) {
  const known = status as OrderStatus;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-display text-[13px] font-bold whitespace-nowrap",
        STATUS_BG_CLASS[known] ?? "bg-muted",
        STATUS_TEXT_CLASS[known] ?? "text-muted-foreground",
      )}
    >
      <span
        className={cn(
          "size-[7px] shrink-0 rounded-full",
          STATUS_DOT_CLASS[known] ?? "bg-muted-foreground",
        )}
      />
      {ORDER_STATUS_LABELS[known] ?? status}
    </span>
  );
}

export default function AdminOrdersPage() {
  const dispatch = useDispatch();
  const { data: orders, isLoading, error, refetch } = useAdminOrders();
  const [updating, setUpdating] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [sort, setSort] = useState<SortKey>("newest");
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);

  const changeStatus = useCallback(
    async (orderId: string, status: string) => {
      setUpdating(orderId);
      try {
        const res = await fetch(`/api/admin/orders/${orderId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        if (!res.ok) throw new Error(data.error ?? "Update failed");
        await refetch();
        dispatch(showToast("Order status updated"));
      } catch (e) {
        dispatch(
          showErrorToast(e instanceof Error ? e.message : "Update failed"),
        );
      } finally {
        setUpdating(null);
      }
    },
    [dispatch, refetch],
  );

  const stats = useMemo(() => {
    const all = orders ?? [];
    const today = yangonDay(new Date());
    return {
      pending: all.filter((o) => o.status === "pending").length,
      delivering: all.filter((o) => o.status === "delivering").length,
      todayRevenue: all
        .filter(
          (o) => o.status !== "cancelled" && yangonDay(o.createdAt) === today,
        )
        .reduce((sum, o) => sum + o.totalAmount, 0),
    };
  }, [orders]);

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
        o.customerName,
        o.customerPhone,
        o.deliveryAddress,
        o.paymentMethod,
        ORDER_STATUS_LABELS[o.status as OrderStatus] ?? o.status,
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
  }, [orders, query, statusFilter, sort]);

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
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3.5">
      <h1 className="font-display text-[34px] leading-none font-extrabold tracking-[-0.02em]">
        Orders
      </h1>
      <div className="flex flex-wrap gap-2">
        <div className="flex items-baseline gap-2 rounded-lg border border-ink/10 bg-white px-3.5 py-2">
          <span className="size-[9px] shrink-0 self-center rounded-full bg-yellow-400" />
          <b className="font-display text-xl font-extrabold">{stats.pending}</b>
          <span className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
            Pending
          </span>
        </div>
        <div className="flex items-baseline gap-2 rounded-lg border border-ink/10 bg-white px-3.5 py-2">
          <span className="size-[9px] shrink-0 self-center rounded-full bg-brand" />
          <b className="font-display text-xl font-extrabold">
            {stats.delivering}
          </b>
          <span className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
            Delivering
          </span>
        </div>
        <div className="flex items-baseline gap-2 rounded-lg border border-ink/10 bg-white px-3.5 py-2">
          <b className="font-display text-xl font-extrabold">
            {formatKs(stats.todayRevenue)}
          </b>
          <span className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
            Today revenue
          </span>
        </div>
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <div>
        {header}
        <ul className="space-y-2.5" aria-label="Loading orders">
          {[0, 1, 2].map((i) => (
            <li
              key={i}
              className="rounded-2xl border border-ink/10 bg-white p-4"
            >
              <div className="flex justify-between gap-2">
                <Skeleton className="h-5 w-40 sm:w-56" />
                <Skeleton className="h-7 w-24 rounded-full sm:w-32" />
              </div>
              <Skeleton className="mt-2 h-4 w-full max-w-72" />
              <Skeleton className="mt-3 h-4 w-2/3" />
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (error)
    return (
      <p className="text-sm font-bold text-destructive">
        Could not load orders.
      </p>
    );
  if (!orders || orders.length === 0)
    return (
      <div>
        {header}
        <p className="text-muted-foreground">No orders yet.</p>
      </div>
    );

  function orderDetail(order: OrderWithItems) {
    const subtotal = itemsSubtotal(order);
    // No delivery-fee column: total was snapshotted at checkout as
    // subtotal − discount + fee, so the fee is what remains.
    const deliveryFee = order.totalAmount - subtotal + order.discountAmount;
    const proof = proofHref(order);
    const isUpdating = updating === order.id;
    return (
      <div className="grid gap-4 border-t border-ink/10 bg-[#FCFBF8] p-[18px] sm:gap-[22px] md:grid-cols-[1.25fr_1fr]">
        <div>
          <h3 className="mb-2.5 font-display text-sm font-bold tracking-wide text-muted-foreground uppercase">
            Items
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
              <span>Subtotal</span>
              <span>{formatKs(subtotal)}</span>
            </p>
            <p className="flex justify-between py-1">
              <span>Delivery</span>
              <span>{deliveryFee > 0 ? formatKs(deliveryFee) : "—"}</span>
            </p>
            {order.discountAmount > 0 && (
              <p className="flex justify-between py-1">
                <span>
                  Discount{order.promoCode ? ` (${order.promoCode})` : ""}
                </span>
                <span className="text-green-700">
                  −{formatKs(order.discountAmount)}
                </span>
              </p>
            )}
            <p className="mt-1.5 flex justify-between border-t-[1.5px] border-ink pt-2.5 font-display text-[17px] font-extrabold text-ink">
              <span>Total</span>
              <span>{formatKs(order.totalAmount)}</span>
            </p>
          </div>
        </div>
        <div>
          <h3 className="mb-2.5 font-display text-sm font-bold tracking-wide text-muted-foreground uppercase">
            Customer
          </h3>
          <p className="text-sm leading-relaxed font-bold">
            {order.customerName}
            <br />
            <span className="text-muted-foreground">
              {order.customerPhone}
            </span>
            <br />
            {order.deliveryAddress}
            <br />
            <span className="text-muted-foreground">
              Payment · {PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod}
            </span>
          </p>
          {proof && (
            <a
              href={proof}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 font-display text-[13.5px] font-bold text-white transition-transform active:scale-[0.97]"
            >
              <ReceiptText className="size-4" aria-hidden />
              View payment proof
            </a>
          )}
          {order.proofDuplicateWarning && (
            <p className="mt-2.5 rounded-[10px] bg-yellow-100 px-3.5 py-2.5 text-[13px] font-bold text-yellow-800">
              Warning: this payment screenshot is identical to one this
              customer already used on an earlier order. Check it
              carefully before confirming.
            </p>
          )}
          {order.promoCode && (
            <p className="mt-2.5">
              <span className="inline-block rounded-full bg-green-100 px-3 py-1 text-[12.5px] font-extrabold text-green-800">
                Promo: {order.promoCode}
              </span>
            </p>
          )}
          {order.status === "cancelled" && (
            <p className="mt-2.5 rounded-[10px] bg-red-100 px-3.5 py-2.5 text-[13px] font-bold text-red-800">
              This order is cancelled.
            </p>
          )}
          <p className="mt-3 text-xs break-all text-muted-foreground">
            Order {order.id}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 border-t border-ink/10 pt-4 md:col-span-2">
          <span className="font-display text-sm font-bold">Update status</span>
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label={`Status for order from ${order.customerName}`}
          >
            {ORDER_STATUSES.map((s) => {
              const current = order.status === s;
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={current}
                  disabled={isUpdating}
                  onClick={() => {
                    if (!current) changeStatus(order.id, s);
                  }}
                  className={cn(
                    "rounded-full border-[1.5px] px-4 py-2 font-display text-[13.5px] font-bold transition-colors disabled:opacity-50",
                    current
                      ? "border-ink bg-ink text-white"
                      : "border-ink/15 bg-white hover:border-ink",
                  )}
                >
                  {ORDER_STATUS_LABELS[s]}
                </button>
              );
            })}
          </div>
          {isUpdating && (
            <span className="text-[13px] font-bold text-muted-foreground">
              Updating…
            </span>
          )}
        </div>
      </div>
    );
  }

  const filterChips = [{ value: "", label: "All", count: orders.length }].concat(
    ORDER_STATUSES.map((s) => ({
      value: s as string,
      label: ORDER_STATUS_LABELS[s],
      count: statusCounts.get(s) ?? 0,
    })),
  );

  return (
    <div>
      {header}

      {/* Search + status pills + sort */}
      <div className="mb-3.5 flex flex-wrap items-center gap-2.5">
        <label className="flex h-[42px] w-full min-w-0 items-center gap-2 rounded-full border-[1.5px] border-ink/10 bg-white px-4 transition-colors focus-within:border-ink sm:w-auto sm:max-w-[260px] sm:flex-1">
          <Search className="size-[17px] shrink-0 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              resetPage();
            }}
            placeholder="Search id, name, phone…"
            aria-label="Search orders"
            className="w-full bg-transparent text-[14.5px] font-semibold outline-none placeholder:text-muted-foreground/70"
          />
        </label>
        <div
          className="order-3 flex w-full min-w-0 gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] xl:order-2 xl:w-auto xl:flex-1 [&::-webkit-scrollbar]:hidden"
          role="group"
          aria-label="Filter by status"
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
            aria-label="Sort orders"
            className="order-2 flex-1 shrink-0 rounded-full bg-white sm:ml-auto sm:w-[190px] sm:flex-none xl:order-3 xl:ml-0"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((option) => (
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
          No orders match — check the filter / search.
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
                    className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 p-4 text-left md:grid-cols-[148px_minmax(0,1fr)_minmax(0,1.5fr)_108px_136px_24px] md:gap-x-3.5 md:px-[18px] md:py-[15px]"
                  >
                    <span className="col-start-1 row-start-1 min-w-0 md:col-start-1">
                      <span className="font-display text-base font-extrabold">
                        #{order.id.slice(0, 8)}
                      </span>
                      <span className="block text-[12.5px] font-bold text-muted-foreground">
                        {formatOrderDate(order.createdAt)}
                      </span>
                    </span>
                    <span className="col-start-1 row-start-2 min-w-0 md:col-start-2 md:row-start-1">
                      <span className="block truncate text-[14.5px] font-extrabold">
                        {order.customerName}
                      </span>
                      <span className="block text-[12.5px] font-bold text-muted-foreground">
                        {order.customerPhone}
                      </span>
                    </span>
                    <span className="col-start-1 row-start-3 min-w-0 md:col-start-3 md:row-start-1">
                      <span className="block truncate text-[13.5px] font-semibold text-ink/80">
                        {itemsSummary(order)}
                      </span>
                      <span className="block text-xs font-extrabold tracking-wide text-muted-foreground uppercase">
                        {PAYMENT_LABELS[order.paymentMethod] ??
                          order.paymentMethod}
                      </span>
                    </span>
                    <span className="col-start-2 row-start-2 text-right font-display text-base font-extrabold whitespace-nowrap md:col-start-4 md:row-start-1 md:text-[17px]">
                      {formatKs(order.totalAmount)}
                      <span className="block font-sans text-[11px] font-extrabold text-muted-foreground">
                        {itemCount} {itemCount === 1 ? "item" : "items"}
                      </span>
                    </span>
                    <span className="col-start-2 row-start-1 justify-self-end md:col-start-5 md:row-start-1 md:justify-self-start">
                      <StatusPill status={order.status} />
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
            {safePage * PAGE_SIZE + 1}–
            {Math.min(filtered.length, safePage * PAGE_SIZE + PAGE_SIZE)} of{" "}
            {filtered.length}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={safePage === 0}
              onClick={() => setPage(safePage - 1)}
            >
              Previous
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={safePage >= pageCount - 1}
              onClick={() => setPage(safePage + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
