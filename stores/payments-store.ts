import { createStore } from "stan-js"
import { presetRange } from "@/lib/bill-period"
import { Payment, PaymentFilters } from "@/types/payments"

/** What the payment form needs to know about a customer chosen beforehand. */
export type PresetCustomer = {
  id: number
  package?: { price?: string | number } | null
  subscription_end_date?: string | null
}

export const { useStore: usePaymentsStore, reset: resetPaymentsStore } = createStore({
  isViewPaymentDialogOpen: false,
  isUpsertPaymentDialogOpen: false,
  /** "collect" edits a bill still owed, with the rest of its money filled in. */
  paymentMutationType: "" as "add" | "edit" | "collect" | "renew",
  selectedPayment: {} as Payment,
  /** "add" opened from a customer: that customer is already chosen. */
  presetCustomer: undefined as PresetCustomer | undefined,
  /** "paid": money taken in a date range. "due": every bill still owed, any month or year. */
  paymentTab: "paid" as "paid" | "due",
  paymentFilters: presetRange("month") as PaymentFilters,
})
