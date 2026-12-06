import {
  BarChart3,
  Building2,
  CreditCard,
  Crown,
  HandCoins,
  History,
  Inbox,
  LayoutDashboard,
  type LucideIcon,
  MessageSquareWarning,
  Package2,
  Receipt,
  Settings2,
  User,
  Users,
  Wallet,
  Wifi,
} from "lucide-react"
import type { MessageKey } from "@/lib/i18n"

// ISP-side roles only: the platform owner (SUPER_ADMIN) belongs to no ISP, so ISP pages are hidden from them.
const ISP_STAFF = ["ADMIN", "OWNER", "MANAGER", "STAFF"]
const MANAGERS = ["ADMIN", "OWNER", "MANAGER"]
const OWNERS = ["ADMIN", "OWNER"]

/** What the signed-in person may open: their role, plus what the owner allowed them on top. */
export type Access = {
  kind?: string
  /** reports, expenses, total revenue (owners always have it) */
  accounts?: boolean
  /** the activity log (owners always have it) */
  audit?: boolean
}

type Rule = {
  /** Roles that may open it; omitted = everyone. */
  roles?: string[]
  /** Besides the role, this permission is needed (owners always pass). */
  need?: "accounts" | "audit"
}

export type NavItem = Rule & {
  key: MessageKey
  url: string
  icon: LucideIcon
  /** Other pages that belong to this menu entry (it stays lit on them). */
  also?: string[]
}

export const navItems: NavItem[] = [
  { key: "nav.dashboard", url: "/dashboard", icon: LayoutDashboard, roles: ISP_STAFF },
  { key: "nav.customers", url: "/customers", icon: Users, roles: ISP_STAFF },
  // the price list: staff read it to quote customers (they cannot change it)
  { key: "nav.packages", url: "/packages", icon: Package2, roles: ISP_STAFF },
  { key: "nav.payments", url: "/payments", icon: CreditCard, roles: ISP_STAFF },
  { key: "nav.paymentRequests", url: "/payment-requests", icon: Inbox, roles: ISP_STAFF },
  {
    key: "nav.complaints",
    url: "/complaints",
    icon: MessageSquareWarning,
    roles: ISP_STAFF,
  },
  { key: "nav.sessions", url: "/sessions", icon: Wifi, roles: MANAGERS },
  {
    key: "nav.accounts",
    url: "/accounts/collections",
    icon: HandCoins,
    roles: ISP_STAFF,
    also: ["/accounts"],
  },
  { key: "nav.audit", url: "/audit", icon: History, roles: MANAGERS, need: "audit" },
  {
    key: "nav.organizations",
    url: "/organizations",
    icon: Building2,
    roles: ["SUPER_ADMIN"],
  },
  { key: "nav.platform", url: "/platform", icon: Crown, roles: ["SUPER_ADMIN"] },
  // its own menu: a lapsed subscription still has to be able to reach it and pay
  { key: "nav.billing", url: "/billing", icon: Wallet, roles: OWNERS },
  {
    key: "nav.settings",
    url: "/settings",
    icon: Settings2,
    roles: MANAGERS,
    also: ["/settings/users"],
  },
]

/** Pages that have no menu entry of their own: they sit as tabs under "Accounts" or "Settings". */
export const subPages: NavItem[] = [
  {
    key: "nav.expenses",
    url: "/accounts/expenses",
    icon: Receipt,
    roles: MANAGERS,
    need: "accounts",
  },
  {
    key: "nav.reports",
    url: "/accounts/reports",
    icon: BarChart3,
    roles: MANAGERS,
    need: "accounts",
  },
  { key: "nav.users", url: "/settings/users", icon: User, roles: MANAGERS },
]

/** Pages without a menu entry or tab that are still limited to some roles. */
const EXTRA_RULES: Record<string, Rule> = {
  "/sms": { roles: MANAGERS },
  // everybody may open their own profile, although it lives under /settings/users
  "/settings/users/profile": {},
}

const passes = (rule: Rule, access: Access) => {
  const { kind } = access
  if (rule.roles && !(kind && rule.roles.includes(kind))) return false
  if (!rule.need) return true
  return (
    !!kind && (OWNERS.includes(kind) || kind === "SUPER_ADMIN" || !!access[rule.need])
  )
}

export const canSee = (item: Rule, access: Access) => passes(item, access)

const onPath = (path: string, url: string) => path === url || path.startsWith(`${url}/`)

/** The menu entry or tab a path belongs to. */
function pageFor(path: string) {
  return [...subPages, ...navItems].find((i) => onPath(path, i.url))
}

/** May this person open the page at `path`? Unlisted pages (profile, ...) are open to everyone signed in. */
export function canOpen(path: string, access: Access) {
  const rule = EXTRA_RULES[path] ?? pageFor(path)
  return !rule || passes(rule, access)
}

/** Is this menu entry the one the current page belongs to? */
export const isCurrent = (item: NavItem, path: string) =>
  onPath(path, item.url) || (item.also ?? []).some((url) => onPath(path, url))

/** The heading for a path (a tab's own name, else its menu entry's). */
export function titleFor(path: string): MessageKey | undefined {
  return (pageFor(path) ?? navItems.find((i) => isCurrent(i, path)))?.key
}

export type Section = { tabs: { key: MessageKey; url: string; rule: Rule }[] }

/** Pages that share one menu entry, shown as tabs on top of each of them. */
export const sections: Section[] = [
  {
    tabs: [
      {
        key: "nav.collections",
        url: "/accounts/collections",
        rule: { roles: ISP_STAFF },
      },
      {
        key: "nav.expenses",
        url: "/accounts/expenses",
        rule: { roles: MANAGERS, need: "accounts" },
      },
      {
        key: "nav.reports",
        url: "/accounts/reports",
        rule: { roles: MANAGERS, need: "accounts" },
      },
    ],
  },
  {
    tabs: [
      { key: "nav.settingsGeneral", url: "/settings", rule: { roles: MANAGERS } },
      { key: "nav.users", url: "/settings/users", rule: { roles: MANAGERS } },
    ],
  },
]

/** Tabs for the page at `path` (nothing when the page stands alone or only one tab is allowed). */
export function tabsFor(path: string, access: Access) {
  if (path in EXTRA_RULES) return []
  const section = sections.find((s) => s.tabs.some((tab) => onPath(path, tab.url)))
  const tabs = section?.tabs.filter((tab) => passes(tab.rule, access)) ?? []
  return tabs.length > 1 ? tabs : []
}
