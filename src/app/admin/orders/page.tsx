"use client";

import { useCallback, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import {
  type ColumnDef,
  type FilterFn,
  type Row,
} from "@tanstack/react-table";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from "@/lib/constants";
import { formatKs } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { OrderWithItems } from "@/lib/types";
import { useAdminOrders } from "@/hooks/useOrders";
import { showErrorToast, showToast } from "@/store/uiSlice";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DataTable,
  sortableHeader,
} from "@/components/ui/data-table";
import {
  OrderStatusBadge,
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

/** Link to a proof: the private /api/proofs/[id] route for new
 * orders (owner/admin only — the file has no public URL); the old
 * public URL for legacy rows until they are migrated
 * (docs/proof-migration-plan.md). */
function proofHref(order: OrderWithItems): string | null {
  if (order.paymentProofId) return `/api/proofs/${order.paymentProofId}`;
  return order.paymentProofUrl ?? null;
}

/** Global search: order id, customer, phone, address, payment, items, status. */
const orderFilterFn: FilterFn<OrderWithItems> = (row, _columnId, query) => {
  const o = row.original;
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
  return haystack.includes(String(query).toLowerCase());
};

/**
 * Admin order list: change status, view payment proof.
 *
 * TanStack Table (DESIGN.md §16): sortable Date + Total, global search,
 * status filter chips, pagination, row expansion for the full order
 * detail. Mobile cards are the same table rows — search, filter and
 * sort apply on mobile too. The status change still goes through the
 * same PATCH + refetch + toast as before (stock follows the status
 * via src/lib/order-stock.ts).
 */
export default function AdminOrdersPage() {
  const dispatch = useDispatch();
  const { data: orders, isLoading, error, refetch } = useAdminOrders();
  const [updating, setUpdating] = useState<string | null>(null);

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

  const statusSelect = useCallback(
    (order: OrderWithItems) => {
      const status = order.status as OrderStatus;
      return (
        // shadcn Select (not the old native <select>): the closed state
        // shows the FULL status text on a coloured pill (yellow / blue /
        // orange / green / red per DESIGN.md §13 — the native control
        // truncated to "Deliv…"), and the open menu is a styled cream
        // panel, not the OS-native list. The dots are solid colours so
        // each status reads clearly at small size.
        <Select
          value={status}
          disabled={updating === order.id}
          onValueChange={(value) => changeStatus(order.id, value)}
        >
          <SelectTrigger
            aria-label={`Status for order from ${order.customerName}`}
            className={cn(
              "w-full sm:w-44",
              STATUS_BG_CLASS[status] ?? "bg-muted",
            )}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ORDER_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                <span
                  className={cn(
                    "size-3 shrink-0 rounded-full",
                    STATUS_DOT_CLASS[s as OrderStatus] ?? "bg-muted",
                  )}
                />
                {ORDER_STATUS_LABELS[s as OrderStatus]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    },
    [changeStatus, updating],
  );

  const columns = useMemo<ColumnDef<OrderWithItems, unknown>[]>(
    () => [
      {
        id: "order",
        header: sortableHeader<OrderWithItems>("Order"),
        accessorFn: (o) => new Date(o.createdAt).getTime(),
        cell: ({ row }) => {
          const o = row.original;
          return (
            <div>
              <p className="font-bold">#{o.id.slice(0, 8)}</p>
              <p className="text-muted-foreground">
                {new Date(o.createdAt).toLocaleString()}
              </p>
              <p className="text-muted-foreground">{o.paymentMethod}</p>
              {proofHref(o) && (
                <a
                  href={proofHref(o) as string}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold underline"
                >
                  View payment proof
                </a>
              )}
            </div>
          );
        },
      },
      {
        id: "customer",
        header: "Customer",
        accessorFn: (o) => o.customerName,
        cell: ({ row }) => {
          const o = row.original;
          return (
            <div>
              <p className="font-bold">{o.customerName}</p>
              <p className="text-muted-foreground">{o.customerPhone}</p>
              <p className="text-muted-foreground">{o.deliveryAddress}</p>
            </div>
          );
        },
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
        filterFn: (row, _columnId, value) =>
          value == null || row.original.status === value,
        cell: ({ row }) => <OrderStatusBadge status={row.original.status} />,
      },
      {
        id: "update",
        header: "Update",
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => statusSelect(row.original),
      },
    ],
    [statusSelect],
  );

  if (isLoading) {
    return (
      <div>
        <h1 className="mb-4 font-display text-2xl font-extrabold tracking-[-0.02em]">
          Orders
        </h1>
        <ul className="space-y-4" aria-label="Loading orders">
          {[0, 1, 2].map((i) => (
            <li key={i} className="rounded-[20px] border border-ink/10 bg-white p-4">
              <div className="flex justify-between gap-2">
                <Skeleton className="h-5 w-40 sm:w-56" />
                <Skeleton className="h-8 w-24 rounded-full sm:w-32" />
              </div>
              <Skeleton className="mt-2 h-4 w-full max-w-72" />
              <Skeleton className="mt-3 h-4 w-2/3" />
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (error) return <p className="text-sm font-bold text-destructive">Could not load orders.</p>;
  if (!orders || orders.length === 0)
    return (
      <div>
        <h1 className="mb-4 font-display text-2xl font-extrabold tracking-[-0.02em]">
          Orders
        </h1>
        <p className="text-muted-foreground">No orders yet.</p>
      </div>
    );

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
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-xs font-bold text-muted-foreground">
            Items
          </p>
          {itemLines(order)}
        </div>
        <div className="space-y-1 text-sm">
          <p>
            <span className="font-bold">Deliver to: </span>
            {order.deliveryAddress}
          </p>
          <p>
            <span className="font-bold">Payment: </span>
            {order.paymentMethod}
          </p>
          {order.discountAmount > 0 && (
            <p>
              <span className="font-bold">Promo: </span>
              {order.promoCode} (−{formatKs(order.discountAmount)} off items)
            </p>
          )}
          <p className="break-all text-muted-foreground">
            Order {order.id}
          </p>
          {proofHref(order) && (
            <p>
              <a
                href={proofHref(order) as string}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline"
              >
                View payment proof
              </a>
            </p>
          )}
        </div>
      </div>
    );
  }

  function mobileCard(row: Row<OrderWithItems>) {
    const o = row.original;
    return (
      <div className="rounded-[20px] border border-ink/10 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-bold">
            {o.customerName} · {o.customerPhone} ·{" "}
            {formatKs(o.totalAmount)}
          </p>
          <OrderStatusBadge status={o.status} />
        </div>
        <p className="mt-1 break-words text-sm text-muted-foreground">
          {new Date(o.createdAt).toLocaleString()} · {o.paymentMethod} ·{" "}
          {o.deliveryAddress}
        </p>
        {proofHref(o) && (
          <p className="mt-1 text-sm">
            <a
              href={proofHref(o) as string}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold underline"
            >
              View payment proof
            </a>
          </p>
        )}
        <div className="mt-2">{itemLines(o)}</div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="min-w-48 flex-1">{statusSelect(o)}</div>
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
      <h1 className="mb-4 font-display text-2xl font-extrabold tracking-[-0.02em]">
        Orders
      </h1>
      <DataTable
        columns={columns}
        data={orders}
        searchPlaceholder="Search orders, customers…"
        globalFilterFn={orderFilterFn}
        toolbarExtra={(table) => {
          const column = table.getColumn("status");
          const current =
            (column?.getFilterValue() as string | undefined) ?? "";
          return (
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Filter by status"
            >
              {[{ value: "", label: "All" }].concat(
                ORDER_STATUSES.map((s) => ({
                  value: s,
                  label: ORDER_STATUS_LABELS[s],
                })),
              ).map((chip) => (
                <Button
                  key={chip.value || "all"}
                  type="button"
                  size="sm"
                  variant={current === chip.value ? "default" : "secondary"}
                  aria-pressed={current === chip.value}
                  onClick={() =>
                    column?.setFilterValue(
                      chip.value === "" ? undefined : chip.value,
                    )
                  }
                >
                  {chip.label}
                </Button>
              ))}
            </div>
          );
        }}
        renderExpandedRow={(row) => orderDetail(row.original)}
        renderMobileCard={mobileCard}
      />
    </div>
  );
}
