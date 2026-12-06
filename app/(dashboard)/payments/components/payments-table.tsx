"use client"

import { useMemo } from "react"
import { MobileFab } from "@/components/data-table/mobile-ui"
import {
  useGetDueList,
  useGetPaymentList,
  useGetRenewalList,
} from "@/hooks/rq/use-payment-query"
import { useHydrated } from "@/hooks/use-hydrated"
import { useRolling } from "@/lib/permissions"
import { usePaymentsStore } from "@/stores/payments-store"
import { DuePayments, groupDue } from "./due-payments"
import { PaidPayments } from "./paid-payments"
import { PaymentsUpsertDialog } from "./payments-upsert-dialog"
import { RenewalPayments } from "./renewal-payments"
import { ViewPaymentsDialog } from "./view-payments-dialog"

/** Two tabs: money taken in a date range, and every bill still owed (per customer). */
export function PaymentsTable() {
  const paid = useGetPaymentList()
  // 30-day billing has no monthly bills: the second tab lists whose paid period is over instead
  const rolling = useRolling()
  const due = useGetDueList(!rolling)
  const renewals = useGetRenewalList(rolling)
  // the server has no payments, so neither may the first client render
  const hydrated = useHydrated()
  const { paymentTab, setPaymentMutationType, setIsUpsertPaymentDialogOpen } =
    usePaymentsStore()
  const dueSummary = useMemo(() => groupDue(due.data?.results), [due.data])

  return (
    <div className="space-y-4">
      {paymentTab === "paid" ? (
        <PaidPayments
          rows={hydrated ? paid.data?.results : undefined}
          loading={paid.isLoading || !hydrated}
          dueTotal={rolling ? undefined : due.data ? dueSummary.total : undefined}
          dueCount={
            rolling
              ? renewals.data?.count
              : due.data
                ? dueSummary.groups.length
                : undefined
          }
          rolling={rolling}
        />
      ) : rolling ? (
        <RenewalPayments
          rows={hydrated ? renewals.data?.results : undefined}
          loading={renewals.isLoading || !hydrated}
          paidCount={paid.data?.results.length}
        />
      ) : (
        <DuePayments
          summary={dueSummary}
          loading={due.isLoading || !hydrated}
          paidCount={paid.data?.results.length}
        />
      )}

      <MobileFab
        label="Add"
        className="bottom-36"
        onClick={() => {
          setPaymentMutationType("add")
          setIsUpsertPaymentDialogOpen(true)
        }}
      />
      <PaymentsUpsertDialog />
      <ViewPaymentsDialog />
    </div>
  )
}
