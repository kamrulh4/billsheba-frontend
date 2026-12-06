"use client"

import Link from "next/link"
import { cn } from "@/lib/utils"
import { useT } from "@/providers/locale-provider"

/** Looks like a settings tab; goes to the users page instead of opening panel content. */
export const SETTINGS_TAB_CLASS =
  "inline-flex h-[calc(100%-1px)] shrink-0 flex-1 items-center justify-center whitespace-nowrap rounded-md border border-transparent px-3 py-1 font-medium text-foreground text-sm transition-[color,box-shadow] dark:text-muted-foreground"

export const SETTINGS_LIST_CLASS =
  "no-scrollbar flex h-10 w-full justify-start overflow-x-auto sm:w-fit sm:justify-center"

/** The settings tabs on the users page: the same row as on Settings, with "Users" lit. */
export function SettingsTabBar() {
  const { t } = useT()
  const tabs = [
    ["profile", t("settings.tabProfile")],
    ["payments", t("settings.tabPayments")],
    ["sms", t("settings.tabSms")],
    ["router", t("settings.tabRouter")],
  ] as const
  return (
    <nav
      aria-label="Settings"
      className={cn(
        SETTINGS_LIST_CLASS,
        "mb-4 items-center rounded-lg bg-muted p-[3px] text-muted-foreground",
      )}
    >
      {tabs.map(([key, label]) => (
        <Link key={key} href={`/settings?tab=${key}`} className={SETTINGS_TAB_CLASS}>
          {label}
        </Link>
      ))}
      <span
        aria-current="page"
        className={cn(SETTINGS_TAB_CLASS, "bg-background shadow-sm dark:bg-input/30")}
      >
        {t("nav.users")}
      </span>
    </nav>
  )
}
