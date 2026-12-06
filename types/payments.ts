export type PaymentResponse = {
  code: number
  next: string | null
  previous: string | null
  count: number
  results: Payment[]
}

export type Payment = {
  id: number
  uid: string
  customer: Customer
  entry_by: EntryBy | null
  bill_amount: string
  amount: string
  /** Money the ISP waived on this bill; paid + discount settles the bill. */
  discount: string
  due: string
  billing_month: string
  billing_year: number
  payment_method: string
  paid: boolean
  transaction_id: string
  payment_date: Date | null
  /** 30-day cycle: the day this payment keeps the connection paid up to */
  valid_until?: string | null
  note: string
  created_at: Date
  updated_at: Date
}

/** 30-day cycle: a customer whose paid period is over, ends soon, or never started. */
export type Renewal = {
  id: number
  uid: string
  name: string
  username: string
  phone: string
  area: string
  is_active: boolean
  package: { name: string; price: string } | null
  subscription_end_date: string | null
  /** negative: days since it ran out; null: never paid */
  days_left: number | null
}

export type RenewalResponse = {
  cycle: string
  today?: string
  count: number
  results: Renewal[]
}

export type Customer = {
  id: number
  uid: string
  name: string
  email: string
  phone: string
  address: string
  nid: string
  is_free: boolean
  username: string
  area?: string
  subscription_end_date?: string | null
  package?: { name: string; price: string } | null
}

export type EntryBy = {
  id: number
  uid: string
  first_name: string
  last_name: string
  phone: string
  email: string
}

/** The paid list: money taken between these days (YYYY-MM-DD, both included). */
export type PaymentFilters = {
  start_date: string
  end_date: string
}
