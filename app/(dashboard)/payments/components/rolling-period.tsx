"use client"

import { useEffect, useState } from "react"
import { useFormContext } from "react-hook-form"
import { Tx } from "@/components/tx"
import { FormItem, FormLabel } from "@/components/ui/form"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useGetCustomerList } from "@/hooks/rq/use-customers-query"
import { fromIsoDay, isoDay, packagePrice } from "@/lib/bill-period"
import { useT } from "@/providers/locale-provider"
import { usePaymentsStore } from "@/stores/payments-store"

const PERIODS = [1, 2, 3, 4, 6, 12]

/** The day a connection is paid up to after `periods` more 30-day periods (from today, or from its end if later). */
export function newExpiry(end: string | null | undefined, periods: number) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const current = end ? fromIsoDay(end) : today
  const base = current > today ? current : today
  base.setDate(base.getDate() + 30 * periods)
  return isoDay(base)
}

/**
 * 30-day billing: there is no month to pick. The person chooses for how many 30-day periods the customer
 * pays; the amount follows from the package price, and the new expiry date is shown.
 */
export function RollingPeriod() {
  const form = useFormContext()
  const { t, locale, money, num } = useT()
  const { presetCustomer } = usePaymentsStore()
  const { data } = useGetCustomerList()
  const [periods, setPeriods] = useState(1)

  const id = form.watch("customer_id") as number | undefined
  const customer = data?.results.find((c) => c.id === id) ?? presetCustomer
  const price = Number(packagePrice(customer)) || 0

  // what the customer hands over is the periods' price less any discount the person gives
  const discount = Number(form.watch("discount")) || 0
  useEffect(() => {
    form.setValue("amount", price ? String(Math.max(0, price * periods - discount)) : "")
  }, [form, price, periods, id, discount])

  const expiry =
    customer && price ? newExpiry(customer.subscription_end_date, periods) : ""
  const day = (iso: string) =>
    fromIsoDay(iso).toLocaleDateString(locale === "bn" ? "bn-BD" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })

  return (
    <FormItem>
      <FormLabel>{t("pay.period")}</FormLabel>
      <Select value={String(periods)} onValueChange={(v) => setPeriods(Number(v))}>
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PERIODS.map((n) => (
            <SelectItem key={n} value={String(n)}>
              {t("pay.periodDays", { n: num(30 * n) })}
              {price ? ` · ${money(price * n)}` : ""}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-muted-foreground text-xs">
        {!id ? (
          <Tx>Select customer</Tx>
        ) : price ? (
          <>
            {t("pay.newExpiry")}: <b className="text-foreground">{day(expiry)}</b>
          </>
        ) : (
          <Tx>Customer has no priced package.</Tx>
        )}
      </p>
    </FormItem>
  )
}
