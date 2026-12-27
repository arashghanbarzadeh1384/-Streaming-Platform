"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/ui/empty-state";
import { BulkActionToolbar } from "@/components/admin/bulk-action-toolbar";
import { TableToolbar } from "@/components/admin/table-toolbar";
import { formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface DataTableProps<TData> {
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  searchPlaceholder?: string;
  toolbar?: ReactNode;
  bulkActions?: (rows: TData[], clear: () => void) => ReactNode;
  pageSize?: number;
  initialSorting?: SortingState;
  initialSearch?: string;
  getRowId?: (row: TData) => string;
  emptyTitle?: string;
  emptyDescription?: string;
  enableSelection?: boolean;
}

export function DataTable<TData>({
  data,
  columns,
  searchPlaceholder = "جست‌وجو...",
  toolbar,
  bulkActions,
  pageSize = 8,
  initialSorting = [],
  initialSearch = "",
  getRowId,
  emptyTitle = "موردی پیدا نشد",
  emptyDescription = "عبارت جست‌وجو یا فیلترها را تغییر دهید.",
  enableSelection = true,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
  const [globalFilter, setGlobalFilter] = useState(initialSearch);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize });

  const allColumns = useMemo<ColumnDef<TData, unknown>[]>(() => {
    if (!enableSelection) return columns;
    const selectColumn: ColumnDef<TData, unknown> = {
      id: "select",
      enableSorting: false,
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(value === true)}
          aria-label="انتخاب همه ردیف‌های این صفحه"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(value === true)}
          aria-label="انتخاب ردیف"
        />
      ),
    };
    return [selectColumn, ...columns];
  }, [columns, enableSelection]);

  // TanStack Table exposes a mutable table instance; keeping it in a memoized hook is the supported pattern.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns: allColumns,
    state: { sorting, rowSelection, globalFilter, pagination },
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    globalFilterFn: "includesString",
    autoResetPageIndex: false,
  });

  const selectedRows = table.getSelectedRowModel().rows.map((row) => row.original);
  const clearSelection = () => table.resetRowSelection();
  const pageCount = Math.max(1, table.getPageCount());
  const pageIndex = table.getState().pagination.pageIndex;

  return (
    <div>
      <TableToolbar searchValue={globalFilter} onSearchChange={(value) => { setGlobalFilter(value); setPagination((current) => ({ ...current, pageIndex: 0 })); }} searchPlaceholder={searchPlaceholder}>
        {toolbar}
      </TableToolbar>
      {bulkActions && <BulkActionToolbar count={selectedRows.length} onClear={clearSelection}>{bulkActions(selectedRows, clearSelection)}</BulkActionToolbar>}
      <div className="overflow-hidden rounded-2xl border border-border bg-surface/50">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="border-b border-border bg-surface-2/65">
                  {headerGroup.headers.map((header) => {
                    const canSort = header.column.getCanSort();
                    const sorted = header.column.getIsSorted();
                    return (
                      <th key={header.id} className="whitespace-nowrap px-4 py-3 text-start text-xs font-semibold text-muted">
                        {header.isPlaceholder ? null : canSort ? (
                          <button type="button" onClick={header.column.getToggleSortingHandler()} className="inline-flex items-center gap-1.5 rounded-md transition-colors hover:text-foreground">
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            {sorted === "asc" ? <ArrowUp className="size-3.5" /> : sorted === "desc" ? <ArrowDown className="size-3.5" /> : <ArrowUpDown className="size-3.5 opacity-45" />}
                          </button>
                        ) : flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={allColumns.length} className="p-4">
                    <EmptyState title={emptyTitle} description={emptyDescription} className="border-0 bg-transparent py-10" />
                  </td>
                </tr>
              ) : table.getRowModel().rows.map((row) => (
                <tr key={row.id} data-state={row.getIsSelected() && "selected"} className="border-b border-border transition-colors last:border-0 hover:bg-surface-2/40 data-[state=selected]:bg-primary/5">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className={cn("px-4 py-3 align-middle", cell.column.id === "select" && "w-10")}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-3 border-t border-border bg-surface-2/30 px-4 py-3 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <span>{formatNumber(table.getFilteredRowModel().rows.length)} ردیف · صفحه {formatNumber(pageIndex + 1)} از {formatNumber(pageCount)}</span>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon-sm" onClick={() => table.setPageIndex(0)} disabled={!table.getCanPreviousPage()} aria-label="صفحه اول"><ChevronsRight /></Button>
            <Button variant="ghost" size="icon-sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} aria-label="صفحه قبل"><ChevronRight /></Button>
            <Button variant="ghost" size="icon-sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} aria-label="صفحه بعد"><ChevronLeft /></Button>
            <Button variant="ghost" size="icon-sm" onClick={() => table.setPageIndex(pageCount - 1)} disabled={!table.getCanNextPage()} aria-label="صفحه آخر"><ChevronsLeft /></Button>
          </div>
        </div>
      </div>
    </div>
  );
}
