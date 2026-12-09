"use client"

import { ArrowLeft, Phone } from "lucide-react"
import Link from "next/link"
import { useMemo, useState } from "react"
import { DeleteAlertDialog } from "@/components/core/delete-alert-dialog"
import { Button } from "@/components/ui/button"
import { useDeletePayment, useGetDueList } from "@/hooks/rq/use-payment-query"
import { useHydrated } from "@/hooks/use-hydrated"
import { billLabel } from "@/lib/bill-period"
import { useCan } from "@/lib/permissions"
import { telHref } from "@/lib/utils"
import { useT } from "@/providers/locale-provider"
import type { Payment } from "@/types/payments"
import { groupDue } from "./due-payments"
import { Stat, useCollect } from "./payments-parts"
import { PaymentsUpsertDialog } from "./payments-upsert-dialog"

const left = (b: Payment) =>
  Math.max(0, Number(b.bill_amount) - Number(b.discount || 0) - Number(b.amount || 0))

/** One customer's unpaid bills, month by month, each with its own Collect (and Delete for managers). */
export function DueCustomerDetail({ customerId }: { customerId: number }) {
  const { t, num, money, locale } = useT()
  const { manage } = useCan()
  const collect = useCollect()
  const hydrated = useHydrated()
  const due = useGetDueList()
  const { mutate: remove, isPending } = useDeletePayment()
  const [toDelete, setToDelete] = useState<Payment | null>(null)

  const group = useMemo(
    () => groupDue(due.data?.results).groups.find((g) => g.customer.id === customerId),
    [due.data, customerId],
  )
  const loading = due.isLoading || !hydrated
  const customer = group?.customer
  const tel = telHref(customer?.phone)

  const back = (
    <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
      <Link href="/payments">
        <ArrowLeft />
        {t("pay.backToDue")}
      </Link>
    </Button>
  )

  if (loading) {
    return (
      <div className="space-y-4">
        {back}
        <div className="h-40 animate-pulse rounded-md border bg-muted/40" />
      </div>
    )
  }

  if (!group || !customer) {
    return (
      <div className="space-y-4">
        {back}
        <p className="py-10 text-center text-muted-foreground text-sm">
          {t("pay.nothingDueFor")}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {back}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-bold text-2xl">{customer.name || customer.username}</h1>
          <p className="text-muted-foreground text-sm">
            {[customer.username, customer.phone, customer.area]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        {tel && (
          <Button asChild variant="outline" size="sm">
            <a href={tel}>
              <Phone />
              {t("pay.call")}
            </a>
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-8">
        <Stat label={t("pay.totalDue")} value={money(group.due)} tone="red" />
        <Stat label={t("pay.bills")} value={num(group.bills.length)} />
        {customer.package && (
          <Stat
            label={t("pay.package")}
            value={`${customer.package.name} · ${money(Number(customer.package.price))}`}
          />
        )}
      </div>

      <div className="divide-y rounded-md border">
        <div className="hidden grid-cols-[1fr_6rem_6rem_6rem_6rem_auto] gap-4 bg-muted/40 px-4 py-2 font-medium text-muted-foreground text-xs md:grid">
          <span>{t("pay.billMonth")}</span>
          <span className="text-right">{t("pay.billAmount")}</span>
          <span className="text-right">{t("pay.discount")}</span>
          <span className="text-right">{t("pay.given")}</span>
          <span className="text-right">{t("pay.left")}</span>
          <span className="w-44 text-right">{t("pay.actions")}</span>
        </div>
        {group.bills.map((b) => (
          <div
            key={b.id}
            className="grid grid-cols-2 items-center gap-x-4 gap-y-2 px-4 py-3 md:grid-cols-[1fr_6rem_6rem_6rem_6rem_auto]"
          >
            <span className="font-semibold">
              {billLabel(b.billing_month, b.billing_year, locale)}
            </span>
            <span className="text-right font-bold text-red-600 tabular-nums md:order-5 dark:text-red-400">
              {money(left(b))}
            </span>
            <span className="hidden text-right tabular-nums md:order-2 md:block">
              {money(Number(b.bill_amount))}
            </span>
            <span className="hidden text-right text-muted-foreground tabular-nums md:order-3 md:block">
              {Number(b.discount) > 0 ? money(Number(b.discount)) : "—"}
            </span>
            <span className="hidden text-right text-muted-foreground tabular-nums md:order-4 md:block">
              {Number(b.amount) > 0 ? money(Number(b.amount)) : "—"}
            </span>
            <div className="col-span-2 flex justify-end gap-2 md:order-6 md:col-span-1 md:w-44">
              {manage && (
                <Button
                  size="sm"
                  variant="outline"
                  className="text-destructive"
                  onClick={() => setToDelete(b)}
                >
                  {t("common.delete")}
                </Button>
              )}
              <Button size="sm" onClick={() => collect(b)}>
                {t("pay.collect")}
              </Button>
            </div>
          </div>
        ))}
      </div>

      <DeleteAlertDialog
        open={!!toDelete}
        setOpen={(open: boolean) => !open && setToDelete(null)}
        resource={
          toDelete
            ? `${customer.name || customer.username} — ${billLabel(toDelete.billing_month, toDelete.billing_year, locale)} (${money(left(toDelete))})`
            : ""
        }
        loading={isPending}
        onDelete={() => {
          if (toDelete) remove(toDelete.uid)
          setToDelete(null)
        }}
      />
      <PaymentsUpsertDialog />
    </div>
  )
}
