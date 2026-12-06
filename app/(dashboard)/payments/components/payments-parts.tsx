"use client"

import type { Table } from "@tanstack/react-table"
import { Download, Plus } from "lucide-react"
import type * as React from "react"
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options"
import { Button } from "@/components/ui/button"
import { billLabel, billTone, fromIsoDay } from "@/lib/bill-period"
import { useCan, useRolling } from "@/lib/permissions"
import { cn } from "@/lib/utils"
import { useT } from "@/providers/locale-provider"
import { type PresetCustomer, usePaymentsStore } from "@/stores/payments-store"
import type { Payment } from "@/types/payments"

const TONES = {
  ahead: "border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-300",
  current: "border-border text-muted-foreground",
  behind: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300",
}

const chipBase =
  "inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] leading-4"

/**
 * The month and year a bill is for, coloured against `at` (the month the money came in, or
 * this month for a bill still owed): blue = paid ahead, grey = that month, red = an old month.
 */
export function BillChip({
  bill,
  at,
  tag = true,
  onClick,
}: {
  bill: Payment
  at: Date
  /** Spell out "advance" / "due" next to the month. */
  tag?: boolean
  /** Makes the chip a button (e.g. collect this very month). */
  onClick?: () => void
}) {
  const { locale, t } = useT()
  if (bill.valid_until) {
    // 30-day billing: no month, the payment keeps the connection on until this day
    const date = fromIsoDay(bill.valid_until).toLocaleDateString(
      locale === "bn" ? "bn-BD" : "en-GB",
      { day: "numeric", month: "short", year: "numeric" },
    )
    return <span className={cn(chipBase, TONES.ahead)}>{t("pay.until", { date })}</span>
  }
  const tone = billTone(bill.billing_month, bill.billing_year, at)
  const word =
    tone === "ahead" ? t("pay.ahead") : tone === "behind" ? t("pay.behind") : ""
  const label = billLabel(bill.billing_month, bill.billing_year, locale)
  const className = cn(chipBase, TONES[tone])
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        title={`${t("pay.collect")}: ${label}`}
        className={cn(
          className,
          "cursor-pointer transition hover:ring-2 hover:ring-primary/40 active:scale-95",
        )}
      >
        {label}
      </button>
    )
  }
  return (
    <span className={className}>
      {label}
      {tag && word && ` · ${word}`}
    </span>
  )
}

/** Opens the payment form on a bill still owed, with the rest of its money filled in. */
export function useCollect() {
  const { setSelectedPayment, setPaymentMutationType, setIsUpsertPaymentDialogOpen } =
    usePaymentsStore()
  return (bill: Payment) => {
    // the form sends the bill's whole amount, so what was given before stays counted
    const full = Number(bill.bill_amount) - Number(bill.discount || 0)
    setSelectedPayment({
      ...bill,
      amount: String(Math.max(0, full)),
      // a bill nobody has paid towards carries the generator's placeholder method
      payment_method: Number(bill.amount) > 0 ? bill.payment_method : "CASH",
      payment_date: new Date(),
    })
    setPaymentMutationType("collect")
    setIsUpsertPaymentDialogOpen(true)
  }
}

/** Opens the payment form for a customer on a 30-day cycle: they choose for how long they pay. */
export function useRenew() {
  const { setPresetCustomer, setPaymentMutationType, setIsUpsertPaymentDialogOpen } =
    usePaymentsStore()
  return (customer: PresetCustomer) => {
    setPresetCustomer(customer)
    setPaymentMutationType("renew")
    setIsUpsertPaymentDialogOpen(true)
  }
}

/** Title, a one-line summary, and Export / Columns / Add on the right (desktop). */
export function PaymentsHeader({
  subtitle,
  onExport,
  table,
}: {
  subtitle: string
  onExport?: () => void
  table?: Table<Payment>
}) {
  const { t, p } = useT()
  const { manage } = useCan()
  const { setPaymentMutationType, setIsUpsertPaymentDialogOpen } = usePaymentsStore()
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="font-bold text-2xl">{t("pay.title")}</h1>
        <p className="text-muted-foreground text-sm">{subtitle}</p>
      </div>
      <div className="flex items-center gap-2">
        {manage && onExport && (
          <Button variant="outline" onClick={onExport}>
            <Download />
            {t("pay.export")}
          </Button>
        )}
        {table && (
          <DataTableViewOptions table={table} label={p("Columns")} className="ml-0 h-9" />
        )}
        <Button
          onClick={() => {
            setPaymentMutationType("add")
            setIsUpsertPaymentDialogOpen(true)
          }}
        >
          <Plus />
          {t("pay.add")}
        </Button>
      </div>
    </div>
  )
}

/** Paid / Due switch: a segmented control on desktop, pills on a phone. */
export function PaymentsTabs({
  paidCount,
  dueCount,
  pills,
}: {
  paidCount?: number
  dueCount?: number
  pills?: boolean
}) {
  const { t, num } = useT()
  const rolling = useRolling()
  const { paymentTab, setPaymentTab } = usePaymentsStore()
  const tabs = [
    {
      value: "paid" as const,
      label: t("pay.paidTab"),
      count: paidCount === undefined ? "" : num(paidCount),
    },
    {
      value: "due" as const,
      label: rolling ? t("pay.renewTab") : t("pay.dueTab"),
      count:
        dueCount === undefined
          ? ""
          : t(rolling ? "pay.renewTabCount" : "pay.dueTabCount", { n: num(dueCount) }),
    },
  ]
  if (pills) {
    return (
      <div className="flex gap-1.5">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setPaymentTab(tab.value)}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-1.5 text-xs transition-colors",
              paymentTab === tab.value
                ? "border-primary bg-primary font-semibold text-primary-foreground"
                : "text-muted-foreground",
            )}
          >
            {tab.label}
            {tab.count && <span className="ml-1.5 opacity-80">{tab.count}</span>}
          </button>
        ))}
      </div>
    )
  }
  return (
    <div className="flex h-9 items-center gap-0.5 rounded-lg bg-muted p-1">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          aria-pressed={paymentTab === tab.value}
          onClick={() => setPaymentTab(tab.value)}
          className={cn(
            "flex h-7 items-center gap-1.5 rounded-md px-3 font-medium text-sm",
            paymentTab === tab.value
              ? "bg-background shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {tab.label}
          {tab.count && (
            <span className="text-muted-foreground text-xs">{tab.count}</span>
          )}
        </button>
      ))}
    </div>
  )
}

/** The floating totals at the bottom of the list. */
export function SummaryBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-20 z-10 mx-auto flex w-full max-w-3xl items-center justify-between gap-4 rounded-2xl border bg-card/90 px-4 py-2.5 shadow-lg backdrop-blur md:bottom-4">
      {children}
    </div>
  )
}

export function Stat({
  label,
  value,
  tone,
  align,
}: {
  label: string
  value: string
  tone?: "emerald" | "amber" | "red"
  align?: "right" | "center"
}) {
  return (
    <div
      className={cn(
        align === "right" && "text-right",
        align === "center" && "text-center",
      )}
    >
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div
        className={cn(
          "font-bold text-lg tabular-nums",
          tone === "emerald" && "text-emerald-600 dark:text-emerald-400",
          tone === "amber" && "text-amber-600 dark:text-amber-400",
          tone === "red" && "text-red-600 dark:text-red-400",
        )}
      >
        {value}
      </div>
    </div>
  )
}

/** "Show more" under a long list. */
export function MoreButton({ onClick }: { onClick: () => void }) {
  const { t } = useT()
  return (
    <div className="flex justify-center">
      <Button variant="outline" size="sm" onClick={onClick}>
        {t("pay.more")}
      </Button>
    </div>
  )
}
