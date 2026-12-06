/** Money figures come as null when the viewer may not see them (see who may see what on the server). */
export type DashboardResponse = {
  total_customers: number
  active_customers: number
  inactive_customers: number
  new_customers_this_month: number
  current_month_collection: string | null
  total_packages: number
  total_payments: number | null
  total_revenue: string | null
  pending_payments: number
  current_month_payments: number
  current_month_paid_amount: string | null
  current_month_pending_amount: string | null
  /** staff only: what they took themselves */
  my_today_collection?: string
  my_month_collection?: string
  /** staff only: taken this month minus handed over this month */
  my_cash_with_me?: string
  /** staff only: customers who still owe */
  due_customers?: number
}
