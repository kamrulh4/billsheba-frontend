export type Session = {
  id: number
  uid: string
  first_name: string
  last_name: string
  phone: string
  email: string
  gender: string
  image: string
  kind: string
  /** reports, expenses, total revenue (always true for owners) */
  can_view_accounts?: boolean
  /** the activity log (always true for owners) */
  can_view_audit?: boolean
  /** may waive part of a bill (admins and managers always may) */
  can_give_discount?: boolean
  created_at: Date
  updated_at: Date
  /** null for the platform owner (super admin) */
  organization: Organization | null
}

export type Organization = {
  uid: string
  name: string
  phone: string
  email: string
  subscription_status: string
  subscription_end_date: string | null
  /** MONTHLY, or DAYS_30 (paid for 30 days from the day of payment) */
  billing_cycle?: string
  allowed_customer: number
  total_customer: number
}
