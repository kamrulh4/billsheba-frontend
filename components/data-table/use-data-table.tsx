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
  Row,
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
  /** Makes a click on a row (not on a button or link inside it) do something, e.g. open it. */
  onRowClick?: (row: Row<TData>) => void
  /** A header row whenever this key changes from one row to the next (e.g. the day). Left out while sorted. */
  groupRow?: (
    row: Row<TData>,
    table: ReturnType<typeof useReactTable<TData>>,
  ) => { key: string; label: React.ReactNode; aside?: React.ReactNode }
}

const emptyArray = [] as any[]

export function useDataTable<TData, TValue>({
  columns,
  data,
  loading,
  pagination = true,
  initialVisibility = {},
  initialFilters = [],
  groupRow,
  onRowClick,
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

  // rows sorted by a column no longer run day by day
  const grouped = groupRow && sorting.length === 0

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
                table.getRowModel().rows.map((row, index, rows) => {
                  const group = grouped ? groupRow(row, table) : undefined
                  const showGroup =
                    group &&
                    (index === 0 || groupRow?.(rows[index - 1], table).key !== group.key)
                  return (
                    <React.Fragment key={row.id}>
                      {showGroup && (
                        <TableRow className="hover:bg-transparent">
                          <TableCell
                            colSpan={row.getVisibleCells().length}
                            className="pt-4 pb-1.5"
                          >
                            <div className="flex items-baseline justify-between font-semibold">
                              <span>{group.label}</span>
                              {group.aside}
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                      <TableRow
                        data-state={row.getIsSelected() && "selected"}
                        className={onRowClick ? "cursor-pointer" : undefined}
                        onClick={
                          onRowClick
                            ? (e) => {
                                // buttons, links and menus inside the row keep their own clicks (menus
                                // render elsewhere but their clicks still bubble up through React);
                                // so does selecting text
                                const target = e.target as HTMLElement
                                if (
                                  target.closest(
                                    "button, a, input, label, [role=menu], [role=menuitem], [role=dialog]",
                                  ) ||
                                  window.getSelection()?.toString()
                                )
                                  return
                                onRowClick(row)
                              }
                            : undefined
                        }
                      >
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id}>
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </TableCell>
                        ))}
                      </TableRow>
                    </React.Fragment>
                  )
                })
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
