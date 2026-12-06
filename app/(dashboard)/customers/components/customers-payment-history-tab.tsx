import { format } from "date-fns"
import { Plus } from "lucide-react"
import { Tx } from "@/components/tx"
import { Button } from "@/components/ui/button"
import { useGetCustomerPayments } from "@/hooks/rq/use-customers-query"
import { billLabel, fromIsoDay } from "@/lib/bill-period"
import { useT } from "@/providers/locale-provider"
import { useCustomersStore } from "@/stores/customers-store"
import { usePaymentsStore } from "@/stores/payments-store"
import { PaymentsUpsertDialog } from "../../payments/components/payments-upsert-dialog"

export function CustomersPaymentHistoryTab() {
  const { selectedCustomer } = useCustomersStore()
  const { t, locale } = useT()
  // adding a payment is the same form as on the Payments page, with this customer already chosen
  const { setPresetCustomer, setPaymentMutationType, setIsUpsertPaymentDialogOpen } =
    usePaymentsStore()

  const {
    data: payments,
    isLoading,
    isError,
  } = useGetCustomerPayments(selectedCustomer.uid)

  return (
    <div className="flex flex-col lg:flex-row gap-4">
      <div className="flex-1 rounded-lg border bg-card text-card-foreground shadow-sm p-4">
        <div className="flex items-center gap-2 mb-2">
          <span className="inline-block">🧾</span>
          <span className="font-semibold text-lg">
            <Tx>Payment History</Tx>
          </span>
        </div>
        <span className="text-sm text-muted-foreground mb-2 block">
          <Tx>Recent payment transactions</Tx>
        </span>
        <div className="w-full overflow-x-auto">
          <table className="w-full text-sm min-w-[400px]">
            <thead>
              <tr className="border-b">
                <th className="py-2 px-2 text-left">
                  <Tx>Date</Tx>
                </th>
                <th className="py-2 px-2 text-left">
                  <Tx>Month</Tx>
                </th>
                <th className="py-2 px-2 text-left">
                  <Tx>Amount</Tx>
                </th>
                <th className="py-2 px-2 text-left">
                  <Tx>Status</Tx>
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={4} className="py-2 px-2 text-center">
                    <Tx>Loading...</Tx>
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td colSpan={4} className="py-2 px-2 text-center text-red-500">
                    <Tx>Error loading payments</Tx>
                  </td>
                </tr>
              ) : payments && payments.results.length > 0 ? (
                payments.results.map((payment) => (
                  <tr key={payment.uid}>
                    <td className="py-2 px-2">
                      {payment.payment_date
                        ? format(payment.payment_date, "dd/MM/yyyy")
                        : "-"}
                    </td>
                    <td className="py-2 px-2">
                      {payment.valid_until
                        ? t("pay.until", {
                            date: fromIsoDay(payment.valid_until).toLocaleDateString(
                              locale === "bn" ? "bn-BD" : "en-GB",
                              { day: "numeric", month: "short", year: "numeric" },
                            ),
                          })
                        : payment.billing_month
                          ? billLabel(payment.billing_month, payment.billing_year, locale)
                          : "-"}
                    </td>
                    <td className="py-2 px-2">
                      {payment.amount ? `BDT ${payment.amount}` : "-"}
                    </td>
                    <td className="py-2 px-2">
                      <span
                        className={`px-2 py-1 rounded text-xs ${payment.paid ? "bg-green-100 text-green-800" : "bg-orange-100 text-orange-800"}`}
                      >
                        {payment.paid ? "Paid" : "Pending"}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="py-2 px-2 text-center">
                    <Tx>No payments found</Tx>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <div className="w-full space-y-3 rounded-lg border bg-card p-4 text-card-foreground shadow-sm lg:max-w-xs">
        <div className="font-semibold text-lg">
          <Tx>Quick Actions</Tx>
        </div>
        <p className="text-muted-foreground text-sm">{t("pay.customerHint")}</p>
        <Button
          className="w-full"
          onClick={() => {
            setPresetCustomer(selectedCustomer)
            setPaymentMutationType("add")
            setIsUpsertPaymentDialogOpen(true)
          }}
        >
          <Plus />
          <Tx>Add Payment</Tx>
        </Button>
      </div>
      <PaymentsUpsertDialog />
    </div>
  )
}
