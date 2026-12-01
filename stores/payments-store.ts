import { createStore } from "stan-js"
import { currentMonth } from "@/app/(dashboard)/payments/data/data"
import { Payment } from "@/types/payments"

export const { useStore: usePaymentsStore, reset: resetPaymentsStore } = createStore({
  isViewPaymentDialogOpen: false,
  isUpsertPaymentDialogOpen: false,
  paymentMutationType: "" as "add" | "edit",
  selectedPayment: {} as Payment,
  paymentFilters: {
    year: new Date().getFullYear().toString(),
    month: currentMonth() as string,
  },
})
