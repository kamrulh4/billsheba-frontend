import { describe, expect, it } from "vitest"
import { canOpen, canSee, isCurrent, navItems, tabsFor, titleFor } from "@/lib/nav"

const owner = { kind: "ADMIN" }
const manager = { kind: "MANAGER" }
const trusted = { kind: "MANAGER", accounts: true, audit: true }
const staff = { kind: "STAFF" }

const menu = (a: Parameters<typeof canSee>[1]) =>
  navItems.filter((i) => canSee(i, a)).map((i) => i.key)

describe("sidebar", () => {
  it("the owner sees eleven menus, billing and packages among them", () => {
    expect(menu(owner)).toHaveLength(11)
    expect(menu(owner)).toContain("nav.billing")
  })
  it("a manager has no activity log or billing until the owner allows the log", () => {
    expect(menu(manager)).not.toContain("nav.audit")
    expect(menu(manager)).not.toContain("nav.billing")
    expect(menu(trusted)).toContain("nav.audit")
  })
  it("staff get dashboard, customers, the price list, payments, requests, complaints and accounts", () => {
    expect(menu(staff)).toEqual([
      "nav.dashboard",
      "nav.customers",
      "nav.packages",
      "nav.payments",
      "nav.paymentRequests",
      "nav.complaints",
      "nav.accounts",
    ])
  })
})

describe("pages", () => {
  it("reports and expenses need the accounts permission", () => {
    for (const path of ["/accounts/reports", "/accounts/expenses"]) {
      expect(canOpen(path, owner)).toBe(true)
      expect(canOpen(path, manager)).toBe(false)
      expect(canOpen(path, staff)).toBe(false)
      expect(canOpen(path, trusted)).toBe(true)
    }
  })
  it("collections stay open to staff; the activity log does not", () => {
    expect(canOpen("/accounts/collections", staff)).toBe(true)
    expect(canOpen("/audit", staff)).toBe(false)
    expect(canOpen("/audit", manager)).toBe(false)
    expect(canOpen("/audit", owner)).toBe(true)
  })
  it("everybody can open their own profile", () => {
    expect(canOpen("/settings/users/profile", staff)).toBe(true)
    expect(canOpen("/settings/users", staff)).toBe(false)
  })
})

describe("tabs", () => {
  it("accounts: collections, expenses, reports for the owner; only collections (so no tabs) for staff", () => {
    expect(tabsFor("/accounts/expenses", owner).map((t) => t.url)).toEqual([
      "/accounts/collections",
      "/accounts/expenses",
      "/accounts/reports",
    ])
    expect(tabsFor("/accounts/collections", staff)).toEqual([])
    expect(tabsFor("/accounts/collections", manager)).toEqual([])
    expect(tabsFor("/accounts/collections", trusted)).toHaveLength(3)
  })
  it("settings: general and users; none on the profile page or on packages", () => {
    expect(tabsFor("/settings/users", owner).map((t) => t.url)).toEqual([
      "/settings",
      "/settings/users",
    ])
    expect(tabsFor("/packages", owner)).toEqual([])
    expect(tabsFor("/settings/users/profile", owner)).toEqual([])
  })
  it("a tab keeps its menu entry lit and gets its own heading", () => {
    const accounts = navItems.find((i) => i.key === "nav.accounts")!
    expect(isCurrent(accounts, "/accounts/reports")).toBe(true)
    expect(titleFor("/accounts/reports")).toBe("nav.reports")
    expect(titleFor("/payments")).toBe("nav.payments")
  })
})
