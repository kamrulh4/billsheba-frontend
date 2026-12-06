"use client"

import { useSession } from "@/hooks/rq/use-auth-query"

/** Mirrors the backend: ADMIN/OWNER/MANAGER manage the ISP, STAFF only collects and views. */
const MANAGER_KINDS = ["ADMIN", "OWNER", "MANAGER"]
const ADMIN_KINDS = ["ADMIN", "OWNER"]

/**
 * What the signed-in user may do. The server is the real gate (it answers 403); this only hides
 * buttons and pages the user could not use anyway. Safe during hydration: everything is false until
 * the session is known.
 */
export function useCan() {
  const { data } = useSession()
  const kind = data?.kind ?? ""
  return {
    kind,
    /** what the owner allowed this person on top of their role (owners always pass) */
    accounts: !!data?.can_view_accounts,
    /** reports, expenses, total revenue: owners, and people the owner allowed */
    money: ADMIN_KINDS.includes(kind) || !!data?.can_view_accounts,
    audit: !!data?.can_view_audit,
    /** waive part of a bill when collecting */
    discount: !!data?.can_give_discount,
    /** edit/delete/import/export, approve requests, packages: Admin, Owner, Manager */
    manage: MANAGER_KINDS.includes(kind),
    /** billing, user management: Admin, Owner */
    admin: ADMIN_KINDS.includes(kind),
  }
}

/** Is this ISP billed per 30 days from the payment day (no monthly bills)? */
export function useRolling() {
  const { data } = useSession()
  const cycle = data?.organization?.billing_cycle
  return !!cycle && cycle !== "MONTHLY"
}

/** The signed-in person's role and extra permissions, as the menus and page guards want them. */
export function useAccess() {
  const { kind, accounts, audit } = useCan()
  return { kind, accounts, audit }
}
