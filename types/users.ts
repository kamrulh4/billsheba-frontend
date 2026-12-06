export type UserResponse = {
  count: number
  next: string
  previous: string
  results: User[]
}

export type User = {
  id: number
  uid: string
  first_name: string
  last_name: string
  phone: string
  email: string
  gender: string
  kind: string
  image: string
  /** set by the owner: may see reports, expenses and everyone's collections */
  can_view_accounts?: boolean
  /** set by the owner: may read the activity log */
  can_view_audit?: boolean
  /** set by the owner: may waive part of a bill when collecting */
  can_give_discount?: boolean
}
