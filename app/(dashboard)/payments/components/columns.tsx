"use client"

import { Column, ColumnDef } from "@tanstack/react-table"
import { ReceiptText } from "lucide-react"
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header"
import { Button } from "@/components/ui/button"
import { billKey } from "@/lib/bill-period"
import type { MessageKey } from "@/lib/i18n/messages"
import { useT } from "@/providers/locale-provider"
import { Payment } from "@/types/payments"
import { collectorName } from "../data/collector"
import { paymentMethods } from "../data/data"
import { BillChip } from "./payments-parts"
import { PaymentsTableRowActions } from "./payments-table-row-actions"

function Header({ column, k }: { column: Column<Payment, unknown>; k: MessageKey }) {
  const { t } = useT()
  return <DataTableColumnHeader column={column} title={t(k)} />
}

/** "Cash · Rahim" (no name when nobody is on record). */
function MethodBy({ p }: { p: Payment }) {
  const { p: phrase } = useT()
  const method = paymentMethods.find((m) => m.value === p.payment_method)?.label
  const by = collectorName(p)
  return (
    <span className="text-sm">
      {[method && phrase(method), by !== "None" && phrase(by)]
        .filter(Boolean)
        .join(" · ")}
    </span>
  )
}

function Time({ p }: { p: Payment }) {
  const { locale } = useT()
  if (!p.payment_date) return <span className="text-muted-foreground">—</span>
  return (
    <span className="text-muted-foreground text-sm tabular-nums">
      {new Date(p.payment_date).toLocaleTimeString(locale === "bn" ? "bn-BD" : "en-US", {
        hour: "numeric",
        minute: "2-digit",
      })}
    </span>
  )
}

function Amount({ p }: { p: Payment }) {
  const { t, money, num } = useT()
  return (
    <div className="text-right">
      <div className="font-semibold tabular-nums">{money(Number(p.amount))}</div>
      {Number(p.discount) > 0 && (
        <div className="text-amber-600 text-xs dark:text-amber-400">
          {t("pay.discountShort", { n: num(Number(p.discount)) })}
        </div>
      )}
    </div>
  )
}

const anyOf = (row: { getValue: (id: string) => unknown }, id: string, value: string[]) =>
  value.includes(String(row.getValue(id)))

/** The paid list: one row per bill, under a header for the day the money came in. */
export const columns: ColumnDef<Payment>[] = [
  {
    id: "customer",
    meta: { label: "Customer" },
    accessorFn: (row) =>
      `${row.customer.username} ${row.customer.name} ${row.customer.phone}`,
    header: ({ column }) => <Header column={column} k="pay.customer" />,
    cell: ({ row }) => {
      const c = row.original.customer
      return (
        <div className="min-w-0">
          <div className="max-w-[260px] truncate font-medium">{c.name || c.username}</div>
          <div className="max-w-[260px] truncate text-muted-foreground text-xs">
            {[c.username, c.phone].filter(Boolean).join(" · ")}
          </div>
        </div>
      )
    },
  },
  {
    id: "bill",
    meta: { label: "Bill" },
    accessorFn: (row) => billKey(row.billing_month, row.billing_year),
    header: ({ column }) => <Header column={column} k="pay.bill" />,
    cell: ({ row }) => (
      <BillChip
        bill={row.original}
        at={row.original.payment_date ? new Date(row.original.payment_date) : new Date()}
      />
    ),
  },
  {
    id: "entry_by",
    meta: { label: "Collected By" },
    accessorFn: (row) => `${collectorName(row)} ${row.entry_by?.phone ?? ""}`,
    filterFn: (row, id, value) => anyOf(row, id, value),
    header: ({ column }) => <Header column={column} k="pay.collector" />,
    cell: ({ row }) => <MethodBy p={row.original} />,
  },
  {
    id: "payment_method",
    accessorKey: "payment_method",
    enableHiding: false,
    filterFn: (row, id, value) => anyOf(row, id, value),
  },
  {
    id: "area",
    accessorFn: (row) => row.customer.area || "",
    enableHiding: false,
    filterFn: (row, id, value) => anyOf(row, id, value),
  },
  {
    id: "payment_date",
    meta: { label: "Time" },
    accessorFn: (row) => (row.payment_date ? new Date(row.payment_date).getTime() : 0),
    header: ({ column }) => <Header column={column} k="pay.time" />,
    cell: ({ row }) => <Time p={row.original} />,
  },
  {
    id: "amount",
    meta: { label: "Amount" },
    accessorFn: (row) => Number(row.amount) || 0,
    header: ({ column }) => (
      <div className="flex justify-end">
        <Header column={column} k="pay.amount" />
      </div>
    ),
    cell: ({ row }) => <Amount p={row.original} />,
  },
  {
    id: "actions",
    cell: ({ row }) => <Actions p={row.original} row={row} />,
  },
]

function Actions({
  p,
  row,
}: {
  p: Payment
  row: Parameters<typeof PaymentsTableRowActions>[0]["row"]
}) {
  const { t } = useT()
  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        variant="ghost"
        size="icon"
        className="size-8 text-emerald-600 dark:text-emerald-400"
        title={t("pay.receipt")}
        aria-label={t("pay.receipt")}
        onClick={() => window.open(`/receipt/${p.uid}`, "_blank", "noopener")}
      >
        <ReceiptText />
      </Button>
      <PaymentsTableRowActions row={row} />
    </div>
  )
}
