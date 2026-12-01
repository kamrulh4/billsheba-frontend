export type CustomerResponse = {
  code: number
  next: string
  previous: null
  count: number
  results: Customer[]
}

export type Customer = {
  /** Filled in client-side from the router's active sessions. */
  presence?: "online" | "offline" | "unknown"
  id: number
  uid: string
  name: string
  email: string | null
  phone: string
  address: string
  area?: string
  nid: string
  is_free: boolean
  package: Package
  connection_start_date: string | null
  subscription_end_date: string | null
  is_active: boolean
  ip_address: string
  mac_address: string
  username: string
  password: string
  connection_type: "DHCP" | "STATIC" | "PPPoE"
  credentials: Credentials
  /** Added in the browser for offline customers: when the router says they dropped. */
  last_seen?: string | null
}

export type Credentials = {}

export type Package = {
  id: number
  uid: string
  name: string
  mikrotik_profile?: string
  speed_mbps: number
  price: string
  description: string | null
}

/** What an edit did on the ISP's MikroTik (absent when the router had nothing to learn). */
export type RouterSync = {
  status: "updated" | "not_found"
  changed: ("username" | "password" | "profile")[]
  reconnect: "done" | "offline" | "failed" | null
}

export type CreateCustomer = {
  name: string
  phone?: string
  address?: string
  nid?: string
  is_free?: boolean
  is_active?: boolean
  ip_address?: string
  mac_address?: string
  username?: string
  password?: string
  connection_type?: "DHCP" | "STATIC" | "PPPoE"
  email?: string | undefined
  package_id?: number | undefined
  connection_start_date?: string | null | undefined
  credentials?: any
}
