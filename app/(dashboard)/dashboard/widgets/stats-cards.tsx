"use client"

import {
  Clock,
  CreditCard,
  DollarSign,
  Package,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react"
import { useT } from "@/providers/locale-provider"
import type { DashboardResponse } from "@/types/dashboard"
import { SmsStatCard } from "./sms-stat-card"
import { StatCard } from "./stat-card"

export function StatsCards({ data }: { data: DashboardResponse | null }) {
  const { t, num, money } = useT()
  const n = (v: number | undefined) => (v === undefined ? "–" : num(v))

  const mine = data?.my_month_collection !== undefined
  const cash = (v: string | null | undefined) => (v == null ? null : money(v))
  const stats = [
    {
      title: t("dash.totalCustomers"),
      value: n(data?.total_customers),
      icon: Users,
      subtitle: `${n(data?.new_customers_this_month)} ${t("dash.newThisMonth")}`,
    },
    // staff see their own figures here instead of the organisation's money
    mine
      ? {
          title: t("dash.myMonth"),
          value: cash(data?.my_month_collection),
          icon: CreditCard,
          tone: "good" as const,
          subtitle: t("dash.onlyYours"),
        }
      : {
          title: t("dash.collectedMonth"),
          value: cash(data?.current_month_collection ?? (data ? null : "0")),
          icon: CreditCard,
          tone: "good" as const,
          subtitle: `${n(data?.current_month_payments)} ${t("dash.paymentsPaid")}`,
        },
    mine
      ? {
          title: t("dash.dueCustomers"),
          value: n(data?.due_customers),
          icon: Clock,
          tone: "bad" as const,
          subtitle: `${n(data?.pending_payments)} ${t("dash.unpaidTotal")}`,
        }
      : {
          title: t("dash.pendingMonth"),
          value: cash(data?.current_month_pending_amount ?? (data ? null : "0")),
          icon: Clock,
          tone: "bad" as const,
          subtitle: `${n(data?.pending_payments)} ${t("dash.unpaidTotal")}`,
        },
    mine
      ? {
          title: t("dash.myToday"),
          value: cash(data?.my_today_collection),
          icon: TrendingUp,
          subtitle: t("dash.onlyYours"),
        }
      : {
          title: t("dash.totalRevenue"),
          value: cash(data?.total_revenue ?? (data ? null : "0")),
          icon: TrendingUp,
          subtitle: t("dash.fromPaid"),
        },
    {
      title: t("dash.activeCustomers"),
      value: n(data?.active_customers),
      icon: UserCheck,
      subtitle: `${n(data?.inactive_customers)} ${t("dash.inactive")}`,
    },
    {
      title: t("dash.packages"),
      value: n(data?.total_packages),
      icon: Package,
      subtitle: t("dash.servicePackages"),
    },
    mine
      ? {
          title: t("dash.cashWithMe"),
          value: cash(data?.my_cash_with_me),
          icon: Wallet,
          tone: "bad" as const,
          subtitle: t("dash.cashWithMeSub"),
        }
      : {
          title: t("dash.totalPayments"),
          value: data?.total_payments == null ? null : n(data.total_payments),
          icon: DollarSign,
          subtitle: t("dash.allPayments"),
        },
  ]
    // a figure the viewer may not see is left out, not shown as zero
    .filter((stat) => stat.value !== null || !data)

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((stat) => (
        <StatCard
          key={stat.title}
          title={stat.title}
          value={stat.value ?? "–"}
          icon={stat.icon}
          tone={stat.tone}
        >
          {stat.subtitle}
        </StatCard>
      ))}
      <SmsStatCard />
    </div>
  )
}
