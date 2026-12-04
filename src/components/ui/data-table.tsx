"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import {
  type ColumnDef,
  type ExpandedState,
  type FilterFn,
  type HeaderContext,
  type Row,
  type SortingState,
  type Table,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  getExpandedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

/**
 * Shared TanStack Table primitive (DESIGN.md §16). One table for every
 * data screen — Admin Orders, Admin Products, My orders, Dashboard
 * recent orders — so sorting, search, filtering, pagination and the
 * mobile card layout never drift apart.
 *
 * Desktop (md+): a proper table in the shop's white rounded card.
 * Mobile (<md): the SAME filtered / sorted / paginated rows as labeled
 * cards, via `renderMobileCard` — never squeezed columns.
 *
 * The toolbar (search + Columns menu) and pagination are part of the
 * primitive; screens add their own extras (e.g. status filter chips)
 * through `toolbarExtra`, which receives the table instance.
 */

export type TableColumnMeta = {
  /** Cell + header alignment. Default left. */
  align?: "left" | "right" | "center";
};

/** Click-to-sort header: arrow shows the direction, click cycles asc → desc. */
export function sortableHeader<TData>(label: string) {
  function SortableHeader({ column }: HeaderContext<TData, unknown>) {
    const sorted = column.getIsSorted();
    return (
      <button
        type="button"
        onClick={() => column.toggleSorting(sorted === "asc")}
        aria-label={`Sort by ${label}`}
        className="inline-flex items-center gap-1 font-bold text-muted-foreground hover:text-ink"
      >
        {label}
        {sorted === "asc" ? (
          <ArrowUp className="size-3.5" />
        ) : sorted === "desc" ? (
          <ArrowDown className="size-3.5" />
        ) : (
          <ArrowUpDown className="size-3.5 opacity-50" />
        )}
      </button>
    );
  }
  return SortableHeader;
}

export interface DataTableProps<TData> {
  columns: ColumnDef<TData, unknown>[];
  data: TData[];
  /** Placeholder for the search box; omit to hide search. */
  searchPlaceholder?: string;
  /** Custom global filter; defaults to TanStack's includesString. */
  globalFilterFn?: FilterFn<TData>;
  /** Extra toolbar content — receives the table (e.g. status chips). */
  toolbarExtra?: (table: Table<TData>) => React.ReactNode;
  /** Rows per page. Default 10. */
  pageSize?: number;
  /** Show the toolbar (search + Columns menu). Default true. */
  showToolbar?: boolean;
  /** Show the pagination footer. Default true. */
  showPagination?: boolean;
  /** Full-width row under an expanded row (detail content). */
  renderExpandedRow?: (row: Row<TData>) => React.ReactNode;
  /** Full-width row after a row regardless of expansion (e.g. edit form). */
  renderExtraRow?: (row: Row<TData>) => React.ReactNode;
  /** Mobile (<md) card for a row, driven by the same table rows. */
  renderMobileCard?: (row: Row<TData>) => React.ReactNode;
  /** Full-width content after a mobile card (e.g. edit form on mobile). */
  renderMobileExtra?: (row: Row<TData>) => React.ReactNode;
  /** Message when the filter matches nothing. */
  emptyMessage?: string;
}

const PAGE_SIZE_OPTIONS = [5, 10, 20];

export function DataTable<TData>({
  columns,
  data,
  searchPlaceholder,
  globalFilterFn,
  toolbarExtra,
  pageSize = 10,
  showToolbar = true,
  showPagination = true,
  renderExpandedRow,
  renderExtraRow,
  renderMobileCard,
  renderMobileExtra,
  emptyMessage = "No results.",
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [expanded, setExpanded] = useState<ExpandedState>({});
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize });
  const [columnsOpen, setColumnsOpen] = useState(false);
  const columnsMenuRef = useRef<HTMLDivElement>(null);

  // Close the Columns menu on any outside click.
  useEffect(() => {
    if (!columnsOpen) return;
    function onClick(event: MouseEvent) {
      if (
        columnsMenuRef.current &&
        !columnsMenuRef.current.contains(event.target as Node)
      ) {
        setColumnsOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [columnsOpen]);

  // A narrow expander column, only when rows can expand. It is never
  // hideable and never in the Columns menu.
  const columnsWithExpander = useMemo(() => {
    if (!renderExpandedRow) return columns;
    const expander: ColumnDef<TData, unknown> = {
      id: "expander",
      header: () => null,
      cell: ({ row }) => (
        <button
          type="button"
          aria-label={
            row.getIsExpanded() ? "Hide details" : "Show details"
          }
          aria-expanded={row.getIsExpanded()}
          onClick={() => row.toggleExpanded()}
          className="flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-cream hover:text-ink"
        >
          {row.getIsExpanded() ? (
            <ChevronDown className="size-4" />
          ) : (
            <ChevronRight className="size-4" />
          )}
        </button>
      ),
      enableSorting: false,
      enableHiding: false,
      meta: { align: "center" } satisfies TableColumnMeta,
    };
    return [expander, ...columns];
  }, [columns, renderExpandedRow]);

  const table = useReactTable({
    data,
    columns: columnsWithExpander,
    state: { sorting, globalFilter, columnVisibility, expanded, pagination },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onColumnVisibilityChange: setColumnVisibility,
    onExpandedChange: setExpanded,
    onPaginationChange: setPagination,
    globalFilterFn: globalFilterFn ?? "includesString",
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const hideableColumns = table
    .getAllLeafColumns()
    .filter((column) => column.getCanHide());
  const rows = table.getRowModel().rows;
  const filteredCount = table.getFilteredRowModel().rows.length;
  const pageStart =
    filteredCount === 0 ? 0 : table.getState().pagination.pageIndex * pagination.pageSize + 1;
  const pageEnd = Math.min(
    (table.getState().pagination.pageIndex + 1) * pagination.pageSize,
    filteredCount,
  );

  function alignClass(column: { columnDef: ColumnDef<TData, unknown> }) {
    const align = (column.columnDef.meta as TableColumnMeta | undefined)
      ?.align;
    return align === "right"
      ? "text-right"
      : align === "center"
        ? "text-center"
        : "text-left";
  }

  return (
    <div>
      {showToolbar && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {searchPlaceholder && (
            <div className="relative min-w-0 flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={globalFilter}
                onChange={(event) => setGlobalFilter(event.target.value)}
                placeholder={searchPlaceholder}
                aria-label="Search"
                className="pl-10"
              />
            </div>
          )}
          {toolbarExtra?.(table)}
          {hideableColumns.length > 0 && (
            <div ref={columnsMenuRef} className="relative ml-auto">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                aria-expanded={columnsOpen}
                aria-haspopup="true"
                onClick={() => setColumnsOpen((open) => !open)}
              >
                <Columns3 />
                Columns
                <ChevronDown
                  className={cn("transition-transform", columnsOpen && "rotate-180")}
                />
              </Button>
              {columnsOpen && (
                <div className="absolute right-0 z-50 mt-2 w-48 rounded-[20px] border border-ink/10 bg-white p-2 shadow-md">
                  {hideableColumns.map((column) => {
                    const label =
                      typeof column.columnDef.header === "string"
                        ? column.columnDef.header
                        : column.id;
                    return (
                      <label
                        key={column.id}
                        className="flex cursor-pointer items-center gap-2 rounded-full px-2 py-2 text-sm hover:bg-cream"
                      >
                        <input
                          type="checkbox"
                          checked={column.getIsVisible()}
                          onChange={(event) =>
                            column.toggleVisibility(event.target.checked)
                          }
                          className="size-4 accent-ink"
                        />
                        {label}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-[20px] border border-ink/10 bg-white md:block">
        <table className="w-full text-left text-sm">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="border-b border-ink/10 text-muted-foreground"
              >
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className={cn("px-4 py-3 font-bold", alignClass(header.column))}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={table.getVisibleLeafColumns().length}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <Fragment key={row.id}>
                  <tr className="border-b border-ink/10 align-top last:border-b-0">
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className={cn("px-4 py-3", alignClass(cell.column))}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    ))}
                  </tr>
                  {row.getIsExpanded() && renderExpandedRow && (
                    <tr key={`${row.id}-expanded`} className="border-b border-ink/10 bg-cream/60 last:border-b-0">
                      <td
                        colSpan={row.getVisibleCells().length}
                        className="px-4 py-4"
                      >
                        {renderExpandedRow(row)}
                      </td>
                    </tr>
                  )}
                  {renderExtraRow?.(row) && (
                    <tr key={`${row.id}-extra`} className="border-b border-ink/10 bg-cream/60 last:border-b-0">
                      <td
                        colSpan={row.getVisibleCells().length}
                        className="px-4 py-4"
                      >
                        {renderExtraRow(row)}
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile cards — same rows as the table above, never squeezed columns */}
      {renderMobileCard && (
        <ul className="space-y-4 md:hidden">
          {rows.length === 0 ? (
            <li className="rounded-[20px] border border-ink/10 bg-white p-4 text-center text-sm text-muted-foreground">
              {emptyMessage}
            </li>
          ) : (
            rows.map((row) => (
              <li key={row.id}>
                {renderMobileCard(row)}
                {renderMobileExtra?.(row)}
              </li>
            ))
          )}
        </ul>
      )}

      {showPagination && filteredCount > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
          <p className="text-muted-foreground">
            Showing {pageStart}–{pageEnd} of {filteredCount}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={String(pagination.pageSize)}
              onValueChange={(value) => table.setPageSize(Number(value))}
            >
              <SelectTrigger
                aria-label="Rows per page"
                className="w-24"
                size="sm"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size} / page
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
              aria-label="Previous page"
            >
              <ChevronLeft />
              Prev
            </Button>
            <span className="text-muted-foreground" aria-live="polite">
              Page {table.getState().pagination.pageIndex + 1} of{" "}
              {table.getPageCount()}
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
              aria-label="Next page"
            >
              Next
              <ChevronRight />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
