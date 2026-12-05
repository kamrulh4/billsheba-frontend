"use client"

import { useMemo } from "react"
import { MobileFab } from "@/components/data-table/mobile-ui"
import { useGetDueList, useGetPaymentList } from "@/hooks/rq/use-payment-query"
import { useHydrated } from "@/hooks/use-hydrated"
import { usePaymentsStore } from "@/stores/payments-store"
import { DuePayments, groupDue } from "./due-payments"
import { PaidPayments } from "./paid-payments"
import { PaymentsUpsertDialog } from "./payments-upsert-dialog"
import { ViewPaymentsDialog } from "./view-payments-dialog"

/** Two tabs: money taken in a date range, and every bill still owed (per customer). */
export function PaymentsTable() {
  const paid = useGetPaymentList()
  const due = useGetDueList()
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
          dueTotal={due.data ? dueSummary.total : undefined}
          dueCount={due.data ? dueSummary.groups.length : undefined}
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
