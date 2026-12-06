import {
  mutationOptions,
  queryOptions,
  useMutation,
  useQuery,
} from "@tanstack/react-query"
import { toast } from "@/lib/toast"
import { httpV1 } from "@/lib/xior"
import { usePaymentsStore } from "@/stores/payments-store"
import {
  Payment,
  PaymentFilters,
  PaymentResponse,
  RenewalResponse,
} from "@/types/payments"

function listPayments(params: Record<string, string | boolean>) {
  return httpV1
    .request<PaymentResponse>({
      method: "GET",
      url: "/payments",
      // the whole range in one go; the page filters and adds up on the client
      params: { page: 1, page_size: 100_000, ...params },
    })
    .then((res) => res.data)
}

/** Money taken between two days. */
export function getPaymentListOptions(filters: PaymentFilters) {
  return queryOptions({
    queryKey: ["payments", "paid", filters],
    queryFn: () => listPayments({ paid: true, ...filters }),
  })
}

/** Every bill still owed by an active customer, whatever its month or year. */
export function getDueListOptions() {
  return queryOptions({
    queryKey: ["payments", "due"],
    queryFn: () => listPayments({ due: true }),
  })
}

/** 30-day cycle: customers whose paid period is over or ends within 3 days (or never began). */
export function getRenewalListOptions() {
  return queryOptions({
    queryKey: ["payments", "renewals"],
    queryFn: () =>
      httpV1
        .request<RenewalResponse>({ method: "GET", url: "/payments/renewals" })
        .then((res) => res.data),
  })
}

function createPaymentOptions() {
  return mutationOptions({
    mutationKey: ["payments", "add"],
    mutationFn: (payload: any) => {
      return httpV1
        .request<Payment>({
          method: "POST",
          url: "/payments",
          data: payload,
        })
        .then((res) => res.data)
    },
    onSuccess: () => {
      toast.success("Payment created successfully")
    },
    onSettled: (_data, _error, _variables, _onMutateResult, context) => {
      context.client.invalidateQueries({ queryKey: ["payments"] })
      // the customer's own history and active status follow the payment
      context.client.invalidateQueries({ queryKey: ["customers"] })
    },
  })
}

function updatePaymentOptions() {
  return mutationOptions({
    mutationKey: ["payments", "update"],
    mutationFn: ({ payload, uid }: { payload: Partial<Payment>; uid: string }) => {
      return httpV1
        .request<Payment>({
          method: "PUT",
          url: `/payments/${uid}`,
          data: payload,
        })
        .then((res) => res.data)
    },
    onSuccess: () => {
      toast.success("Payment updated successfully")
    },

    onSettled: (_data, _error, _variables, _onMutateResult, context) => {
      context.client.invalidateQueries({ queryKey: ["payments"] })
    },
  })
}

function deletePaymentOptions() {
  return mutationOptions({
    mutationKey: ["payments", "delete"],
    mutationFn: (uid: string) => {
      return httpV1
        .request({
          method: "DELETE",
          url: `/payments/${uid}`,
        })
        .then((res) => res.data)
    },
    onSuccess: () => {
      toast.success("Payment deleted successfully")
    },

    onSettled: (_data, _error, _variables, _onMutateResult, context) => {
      context.client.invalidateQueries({ queryKey: ["payments"] })
    },
  })
}

export function useGetPaymentList() {
  const { paymentFilters } = usePaymentsStore()

  return useQuery(getPaymentListOptions(paymentFilters))
}

export function useGetDueList(enabled = true) {
  return useQuery({ ...getDueListOptions(), enabled })
}

export function useCreatePayment() {
  return useMutation(createPaymentOptions())
}

export function useUpdatePayment() {
  return useMutation(updatePaymentOptions())
}

export function useDeletePayment() {
  return useMutation(deletePaymentOptions())
}

export function useGetRenewalList(enabled = true) {
  return useQuery({ ...getRenewalListOptions(), enabled })
}
