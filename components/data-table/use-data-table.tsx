"use client"

import {
  ColumnDef,
  ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
  VisibilityState,
} from "@tanstack/react-table"
import * as React from "react"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useT } from "@/providers/locale-provider"
import { DataTableLoading } from "./data-table-loading"
import { DataTablePagination } from "./data-table-pagination"

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  loading?: boolean
  pagination?: boolean
  /** Columns hidden to begin with, e.g. ones that only exist to be filtered on. */
  initialVisibility?: VisibilityState
  /** Filters already applied on the first render. */
  initialFilters?: ColumnFiltersState
}

const emptyArray = [] as any[]

export function useDataTable<TData, TValue>({
  columns,
  data,
  loading,
  pagination = true,
  initialVisibility = {},
  initialFilters = [],
}: DataTableProps<TData, TValue>) {
  const { p } = useT()
  const [rowSelection, setRowSelection] = React.useState({})
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>(initialVisibility)
  const [columnFilters, setColumnFilters] =
    React.useState<ColumnFiltersState>(initialFilters)
  const [sorting, setSorting] = React.useState<SortingState>([])

  const table = useReactTable({
    // Lists refresh on their own (online status, sessions), and the reader must stay on their page.
    // The page goes back to the first one below, only when the reader filters or sorts.
    autoResetPageIndex: false,
    data: data || emptyArray,
    columns,
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
    },
    initialState: {
      pagination: { pageSize: 20 },
    },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  })

  React.useEffect(() => {
    table.setPageIndex(0)
  }, [columnFilters, sorting, table])

  // rows can disappear from under the last page (someone came online, a bill was deleted)
  const { pageIndex } = table.getState().pagination
  const pageCount = table.getPageCount()
  React.useEffect(() => {
    // an updater, so a filter's jump to the first page (queued just above) is not overwritten
    if (pageCount > 0 && pageIndex >= pageCount)
      table.setPageIndex((current) => Math.min(current, pageCount - 1))
  }, [pageIndex, pageCount, table])

  if (loading) {
    return {
      table,
      render: (
        <DataTableLoading columnCount={table.getAllColumns().length} rowCount={10} />
      ),
    }
  }

  const render = (
    <>
      <div className="space-y-4">
        <div className="rounded-md border">
          <Table>
            <TableHeader className="border-collapse sticky top-0 z-20 bg-background">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    return (
                      <TableHead
                        key={header.id}
                        colSpan={header.colSpan}
                        className="rounded-md"
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                      </TableHead>
                    )
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id} data-state={row.getIsSelected() && "selected"}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-24 text-center">
                    {p("No results.")}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {pagination && <DataTablePagination table={table} />}
      </div>
    </>
  )

  return { table, render }
}
