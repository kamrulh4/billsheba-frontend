import { cacheLife, cacheTag } from "next/cache"
import { BACKEND_ORIGIN } from "@/lib/api-config"
import { defaultPlanNumbers, type PlanNumbers } from "@/lib/plans"
import type { Plan } from "@/types/saas"

/** The public plans, refreshed about once a minute so a price edit shows up without a redeploy. */
export async function getPublicPlans(): Promise<PlanNumbers[]> {
  "use cache"
  cacheLife({ stale: 60, revalidate: 60, expire: 86_400 })
  cacheTag("plans")

  try {
    const res = await fetch(`${BACKEND_ORIGIN}/api/v1/subscriptions`, {
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return defaultPlanNumbers
    const plans = ((await res.json()) as Plan[])
      .filter((p) => Number(p.price) > 0)
      .map((p) => ({
        name: p.name,
        price: Number(p.price),
        customers: p.max_customers,
        sms: p.sms_feature ? p.sms_monthly_quota : 0,
        staff: p.max_users,
      }))
    return plans.length ? plans : defaultPlanNumbers
  } catch {
    return defaultPlanNumbers
  }
}
