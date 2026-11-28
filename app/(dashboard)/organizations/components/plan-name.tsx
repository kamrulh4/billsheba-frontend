"use client"

import { useQuery } from "@tanstack/react-query"
import { plansOptions } from "@/hooks/rq/use-saas-query"

/** An organization stores only the plan's id: show its name and monthly price. */
export function PlanName({ id }: { id: number | null }) {
  const { data } = useQuery(plansOptions())
  const plan = data?.find((p) => p.id === id)
  if (!plan) return <span className="text-muted-foreground">—</span>
  const price = Number(plan.price)
  return (
    <span className="whitespace-nowrap">
      {plan.name}
      {price > 0 && (
        <span className="text-muted-foreground">
          {" "}
          · ৳{price.toLocaleString("en-US")}/mo
        </span>
      )}
    </span>
  )
}
