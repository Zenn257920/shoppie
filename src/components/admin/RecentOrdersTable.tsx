"use client";

import { useMemo } from "react";
import type { ColumnDef, Row } from "@tanstack/react-table";
import { formatKs } from "@/lib/utils";
import { DataTable } from "@/components/ui/data-table";
import { OrderStatusBadge } from "@/components/ui/order-status-badge";

/** One recent order, as getAdminDashboardData returns it. */
export type RecentOrder = {
  id: string;
  customerName: string;
  totalAmount: number;
  status: string;
  createdAt: Date;
};

/**
 * Recent orders on the admin dashboard — a compact TanStack Table
 * (DESIGN.md §16) with no toolbar, search or pagination: it is a
 * glance list of the latest 5, with "View all" next to it. Mobile
 * shows the same rows as compact cards.
 */
export function RecentOrdersTable({ orders }: { orders: RecentOrder[] }) {
  const columns = useMemo<ColumnDef<RecentOrder, unknown>[]>(
    () => [
      {
        id: "customer",
        header: "Customer",
        accessorFn: (o) => o.customerName,
        enableSorting: false,
        cell: ({ row }) => (
          <span className="font-bold">{row.original.customerName}</span>
        ),
      },
      {
        accessorKey: "totalAmount",
        header: "Total",
        enableSorting: false,
        meta: { align: "right" },
        cell: ({ row }) => (
          <span className="font-display font-extrabold">
            {formatKs(row.original.totalAmount)}
          </span>
        ),
      },
      {
        id: "date",
        header: "Date",
        accessorFn: (o) => new Date(o.createdAt).getTime(),
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {new Date(row.original.createdAt).toLocaleString()}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        enableSorting: false,
        cell: ({ row }) => <OrderStatusBadge status={row.original.status} />,
      },
    ],
    [],
  );

  function mobileCard(row: Row<RecentOrder>) {
    const o = row.original;
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-[20px] border border-ink/10 bg-white px-4 py-3">
        <p className="min-w-0 flex-1 break-words font-bold">
          {o.customerName} · {formatKs(o.totalAmount)}
        </p>
        <span className="text-sm text-muted-foreground">
          {new Date(o.createdAt).toLocaleString()}
        </span>
        <OrderStatusBadge status={o.status} />
      </div>
    );
  }

  return (
    <DataTable
      columns={columns}
      data={orders}
      showToolbar={false}
      showPagination={false}
      renderMobileCard={mobileCard}
    />
  );
}
