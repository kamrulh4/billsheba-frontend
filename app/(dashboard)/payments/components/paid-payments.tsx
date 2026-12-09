"use client"

import type { Table } from "@tanstack/react-table"
import { Download, X } from "lucide-react"
import { useMemo, useState } from "react"
import { DataTableCardView } from "@/components/data-table/data-table-card-view"
import { DataTableFacetedFilter } from "@/components/data-table/data-table-faceted-filter"
import { DataTableSearch } from "@/components/data-table/data-table-search"
import {
  activeFilterCount,
  ChipFilter,
  FilterButton,
  FilterSheet,
  MoreMenu,
  resetFilters,
} from "@/components/data-table/mobile-ui"
import { useDataTable } from "@/components/data-table/use-data-table"
import { Button } from "@/components/ui/button"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { rangeLabel } from "@/lib/bill-period"
import { useCan } from "@/lib/permissions"
import { generateAvatarUrl } from "@/lib/utils"
import { useT } from "@/providers/locale-provider"
import { usePaymentsStore } from "@/stores/payments-store"
import type { Payment } from "@/types/payments"
import { collectorName } from "../data/collector"
import { paymentMethods } from "../data/data"
import { downloadPaymentsCsv } from "../data/export-csv"
import { columns } from "./columns"
import { DateRangePicker } from "./date-range-picker"
import {
  BillChip,
  MoreButton,
  PaymentsHeader,
  PaymentsTabs,
  Stat,
  SummaryBar,
} from "./payments-parts"
import { PaymentsTableRowActions } from "./payments-table-row-actions"

const PAGE = 50
const IGNORE = ["customer"]

function dayKey(p: Payment) {
  return p.payment_date ? new Date(p.payment_date).toLocaleDateString("en-CA") : "none"
}

// money per day over the rows on screen, worked out once per filtered list
const sums = new WeakMap<object, Map<string, number>>()
function daySums(table: Table<Payment>) {
  const rows = table.getFilteredRowModel().rows
  let map = sums.get(rows)
  if (!map) {
    map = new Map()
    for (const r of rows) {
      const key = dayKey(r.original)
      map.set(key, (map.get(key) ?? 0) + (Number(r.original.amount) || 0))
    }
    sums.set(rows, map)
  }
  return map
}

export function PaidPayments({
  rows,
  loading,
  dueTotal,
  dueCount,
  rolling,
}: {
  rows?: Payment[]
  loading: boolean
  dueTotal?: number
  dueCount?: number
  /** 30-day billing: no discounts, and the due side is a count of renewals, not money */
  rolling?: boolean
}) {
  const { t, p, locale, money, num } = useT()
  const { manage } = useCan()
  const {
    paymentFilters,
    setPaymentFilters,
    setIsViewPaymentDialogOpen,
    setSelectedPayment,
  } = usePaymentsStore()
  const [sheet, setSheet] = useState(false)
  const [limit, setLimit] = useState(PAGE)

  const dayLabel = (payment: Payment) => {
    if (!payment.payment_date) return t("pay.noDate")
    const d = new Date(payment.payment_date)
    const days = Math.round(
      (new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86_400_000,
    )
    const date = d.toLocaleDateString(locale === "bn" ? "bn-BD" : "en-GB", {
      day: "numeric",
      month: "short",
    })
    if (days === 0) return `${t("pay.today")} · ${date}`
    if (days === 1) return `${t("pay.yesterday")} · ${date}`
    return date
  }
  const daySum = (table: Table<Payment>, payment: Payment) => (
    <span className="font-semibold text-emerald-600 text-sm dark:text-emerald-400">
      {money(daySums(table).get(dayKey(payment)) ?? 0)}
    </span>
  )

  const { table, render } = useDataTable({
    columns,
    data: rows!,
    loading,
    initialVisibility: { payment_method: false, area: false },
    onRowClick: (row) => {
      setSelectedPayment(row.original)
      setIsViewPaymentDialogOpen(true)
    },
    groupRow: (row, table) => ({
      key: dayKey(row.original),
      label: dayLabel(row.original),
      aside: daySum(table, row.original),
    }),
  })

  const coreRows = table.getCoreRowModel().rows
  const { collectors, areas } = useMemo(() => {
    const who = new Map<string, string>()
    const where = new Set<string>()
    for (const row of coreRows) {
      who.set(String(row.getValue("entry_by")), p(collectorName(row.original)))
      if (row.original.customer.area) where.add(row.original.customer.area)
    }
    return {
      collectors: [...who].map(([value, label]) => ({ value, label })),
      areas: [...where].sort().map((a) => ({ value: a, label: a })),
    }
  }, [coreRows, p])

  const shown = table.getFilteredRowModel().rows.map((r) => r.original)
  const collected = shown.reduce((s, x) => s + (Number(x.amount) || 0), 0)
  const discount = shown.reduce((s, x) => s + (Number(x.discount) || 0), 0)
  const isFiltered = activeFilterCount(table, IGNORE) > 0
  const subtitle = `${rangeLabel(paymentFilters, locale)} · ${t("pay.paymentsCount", { n: num(shown.length) })}`
  const exportRows = () => downloadPaymentsCsv(shown)

  const filters = (
    <>
      <ChipFilter
        column={table.getColumn("entry_by")}
        label={t("pay.collector")}
        options={collectors}
      />
      <ChipFilter
        column={table.getColumn("payment_method")}
        label={t("pay.method")}
        options={paymentMethods}
      />
      <ChipFilter
        column={table.getColumn("area")}
        label={t("pay.area")}
        options={areas}
      />
    </>
  )

  return (
    <>
      {/* desktop */}
      <div className="hidden space-y-3 md:block">
        <PaymentsHeader subtitle={subtitle} onExport={exportRows} table={table} />
        <div className="flex flex-wrap items-center gap-2">
          <DataTableSearch
            table={table}
            searchField="customer"
            placeholder={t("pay.search")}
            className="h-9 md:w-56"
          />
          <PaymentsTabs paidCount={rows?.length} dueCount={dueCount} />
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <DataTableFacetedFilter
              inline
              column={table.getColumn("entry_by")}
              title={t("pay.collector")}
              options={collectors}
            />
            <DataTableFacetedFilter
              inline
              column={table.getColumn("payment_method")}
              title={t("pay.method")}
              options={paymentMethods}
            />
            {areas.length > 0 && (
              <DataTableFacetedFilter
                inline
                column={table.getColumn("area")}
                title={t("pay.area")}
                options={areas}
              />
            )}
            <DateRangePicker value={paymentFilters} onChange={setPaymentFilters} />
            {isFiltered && (
              <Button
                variant="ghost"
                onClick={() => resetFilters(table, IGNORE)}
                className="h-9 px-2 text-muted-foreground"
              >
                <X />
                {t("pay.reset")}
              </Button>
            )}
          </div>
        </div>
        {render}
      </div>

      {/* phone */}
      <div className="space-y-2.5 md:hidden">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <DataTableSearch
              table={table}
              searchField="customer"
              placeholder={t("pay.search")}
              className="h-10 rounded-xl md:w-full"
            />
          </div>
          <FilterButton
            count={activeFilterCount(table, IGNORE)}
            onClick={() => setSheet(true)}
          />
          {manage && (
            <MoreMenu>
              <DropdownMenuItem className="py-2.5" onSelect={exportRows}>
                <Download />
                {t("pay.export")}
              </DropdownMenuItem>
            </MoreMenu>
          )}
        </div>
        <PaymentsTabs pills paidCount={rows?.length} dueCount={dueCount} />
        <DateRangePicker
          variant="row"
          value={paymentFilters}
          onChange={setPaymentFilters}
        />
        <FilterSheet
          open={sheet}
          onOpenChange={setSheet}
          onReset={() => resetFilters(table, IGNORE)}
          resultCount={shown.length}
        >
          {filters}
        </FilterSheet>
        <DataTableCardView
          loading={loading}
          table={table}
          limit={limit}
          mapRow={(row) => {
            const x = row.original
            const method = paymentMethods.find((m) => m.value === x.payment_method)?.label
            const by = collectorName(x)
            const time = x.payment_date
              ? new Date(x.payment_date).toLocaleTimeString(
                  locale === "bn" ? "bn-BD" : "en-US",
                  {
                    hour: "numeric",
                    minute: "2-digit",
                  },
                )
              : ""
            return {
              uid: x.uid,
              title: x.customer.name || x.customer.username,
              description: [method && p(method), by !== "None" && p(by), time]
                .filter(Boolean)
                .join(" · "),
              avatar: generateAvatarUrl(x.customer.username || x.customer.name),
              phone: x.customer.phone,
              group: { key: dayKey(x), label: dayLabel(x), aside: daySum(table, x) },
              meta: (
                <BillChip
                  bill={x}
                  at={x.payment_date ? new Date(x.payment_date) : new Date()}
                />
              ),
              trailing: (
                <>
                  <div className="font-semibold tabular-nums">
                    {money(Number(x.amount))}
                  </div>
                  {Number(x.discount) > 0 && (
                    <div className="text-amber-600 text-xs dark:text-amber-400">
                      {t("pay.discountShort", { n: num(Number(x.discount)) })}
                    </div>
                  )}
                </>
              ),
            }
          }}
          renderRowActions={(row) => <PaymentsTableRowActions row={row} />}
          onItemClick={(_item, row) => {
            if (row) {
              setSelectedPayment(row.original)
              setIsViewPaymentDialogOpen(true)
            }
          }}
        />
        {shown.length > limit && <MoreButton onClick={() => setLimit((n) => n + PAGE)} />}
      </div>

      {!loading && shown.length === 0 && (
        <p className="py-6 text-center text-muted-foreground text-sm md:hidden">
          {t("pay.nothingPaid")}
        </p>
      )}

      <SummaryBar>
        <Stat
          label={t("pay.collected", { n: num(shown.length) })}
          value={money(collected)}
          tone="emerald"
        />
        {!rolling && (
          <Stat
            label={t("pay.discount")}
            value={money(discount)}
            tone="amber"
            align="center"
          />
        )}
        {rolling ? (
          <Stat
            label={t("pay.renewTab")}
            value={dueCount === undefined ? "…" : num(dueCount)}
            tone="red"
            align="right"
          />
        ) : (
          <Stat
            label={t("pay.totalDueAll")}
            value={dueTotal === undefined ? "…" : money(dueTotal)}
            tone="red"
            align="right"
          />
        )}
      </SummaryBar>
    </>
  )
}
