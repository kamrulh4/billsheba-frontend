import { createStore } from "stan-js"
import { presetRange } from "@/lib/bill-period"
import { Payment, PaymentFilters } from "@/types/payments"

export const { useStore: usePaymentsStore, reset: resetPaymentsStore } = createStore({
  isViewPaymentDialogOpen: false,
  isUpsertPaymentDialogOpen: false,
  /** "collect" edits a bill still owed, with the rest of its money filled in. */
  paymentMutationType: "" as "add" | "edit" | "collect",
  selectedPayment: {} as Payment,
  /** "paid": money taken in a date range. "due": every bill still owed, any month or year. */
  paymentTab: "paid" as "paid" | "due",
  paymentFilters: presetRange("month") as PaymentFilters,
})
