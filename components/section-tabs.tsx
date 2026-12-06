"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { tabsFor } from "@/lib/nav"
import { useAccess } from "@/lib/permissions"
import { cn } from "@/lib/utils"
import { useT } from "@/providers/locale-provider"

/**
 * The tabs on top of pages that share one menu entry (Accounts: collections, expenses, reports;
 * Settings: general, users, packages). Each page keeps its own address.
 */
export function SectionTabs() {
  const pathname = usePathname() ?? ""
  const access = useAccess()
  const { t } = useT()
  const tabs = tabsFor(pathname, access)
  if (tabs.length === 0) return null
  // "/settings" is also the start of "/settings/users": the longest address that fits is the open tab
  const open = [...tabs]
    .filter((tab) => pathname === tab.url || pathname.startsWith(`${tab.url}/`))
    .sort((a, b) => b.url.length - a.url.length)[0]?.url
  return (
    <nav
      aria-label="Section"
      className="no-scrollbar mb-4 flex w-full items-center gap-0.5 overflow-x-auto rounded-lg bg-muted p-1 sm:w-fit"
    >
      {tabs.map((tab) => {
        const on = tab.url === open
        return (
          <Link
            key={tab.url}
            href={tab.url}
            aria-current={on ? "page" : undefined}
            className={cn(
              "flex h-8 flex-1 items-center justify-center whitespace-nowrap rounded-md px-4 font-medium text-sm sm:flex-none",
              on
                ? "bg-background shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t(tab.key)}
          </Link>
        )
      })}
    </nav>
  )
}
