import { useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useT } from "@/providers/locale-provider"
import { resetPaymentsStore, usePaymentsStore } from "@/stores/payments-store"
import { PaymentsUpsertForm } from "./payments-upsert-form"

export function PaymentsUpsertDialog() {
  const { isUpsertPaymentDialogOpen, setIsUpsertPaymentDialogOpen, paymentMutationType } =
    usePaymentsStore()

  const { t, p } = useT()
  // however the form was closed (saved, cancelled, clicked away), the next one starts blank
  useEffect(() => {
    if (!isUpsertPaymentDialogOpen) {
      resetPaymentsStore("selectedPayment")
      resetPaymentsStore("presetCustomer")
    }
  }, [isUpsertPaymentDialogOpen])
  const title =
    paymentMutationType === "add"
      ? "Add Payment"
      : paymentMutationType === "collect"
        ? t("pay.collectTitle")
        : paymentMutationType === "renew"
          ? t("pay.renewTitle")
          : "Edit Payment"
  const description =
    paymentMutationType === "add"
      ? "Add a new payment to the system."
      : paymentMutationType === "collect"
        ? t("pay.collectHint")
        : paymentMutationType === "renew"
          ? t("pay.renewHint")
          : "Edit the existing payment."

  return (
    <Dialog
      open={isUpsertPaymentDialogOpen}
      onOpenChange={() => {
        resetPaymentsStore("selectedPayment")
        resetPaymentsStore("presetCustomer")
        setIsUpsertPaymentDialogOpen(false)
      }}
    >
      <DialogContent className="max-h-[90vh] max-w-[100vw] rounded-none md:rounded-lg lg:!max-w-[50vw] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{p(title)}</DialogTitle>
          <DialogDescription>{p(description)}</DialogDescription>
        </DialogHeader>
        <PaymentsUpsertForm />
      </DialogContent>
    </Dialog>
  )
}
