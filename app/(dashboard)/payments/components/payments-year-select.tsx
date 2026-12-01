"use client"
import { Tx } from "@/components/tx"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { usePaymentsStore } from "@/stores/payments-store"
import { years } from "../data/data"

export function PaymentsYearSelect() {
  const { paymentFilters, setPaymentFilters } = usePaymentsStore()

  return (
    <Select
      value={paymentFilters.year}
      onValueChange={(year) => setPaymentFilters({ ...paymentFilters, year })}
    >
      <SelectTrigger className="w-[100px]" size="sm">
        <SelectValue placeholder="Year" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>
            <Tx>Years</Tx>
          </SelectLabel>
          {years.map((year) => (
            <SelectItem key={year.value} value={year.value}>
              {year.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
