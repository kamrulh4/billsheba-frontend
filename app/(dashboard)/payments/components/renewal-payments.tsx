"use client"

import { Phone, SearchIcon } from "lucide-react"
import { useDeferredValue, useMemo, useState } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn, generateAvatarUrl, telHref } from "@/lib/utils"
import { useT } from "@/providers/locale-provider"
import type { Renewal } from "@/types/payments"
import {
  MoreButton,
  PaymentsHeader,
  PaymentsTabs,
  Stat,
  SummaryBar,
  useRenew,
} from "./payments-parts"

const PAGE = 50
const ALL = "__all"

/** Expired (red), ending soon (amber), never paid (grey). */
function useStatus() {
  const { t, num } = useT()
  return (r: Renewal) => {
    const left = r.days_left
    if (left === null) return { text: t("pay.neverPaid"), tone: "muted" as const }
    if (left < 0)
      return { text: t("pay.expiredAgo", { n: num(-left) }), tone: "red" as const }
    if (left === 0) return { text: t("pay.expiredToday"), tone: "amber" as const }
    return { text: t("pay.endsIn", { n: num(left) }), tone: "amber" as const }
  }
}

const TONE = {
  red: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300",
  amber: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  muted: "border-border text-muted-foreground",
}

/**
 * The "due" side of 30-day billing: there are no monthly bills, so this lists the customers whose paid
 * period has run out, runs out within 3 days, or never began, with a Renew button for each.
 */
export function RenewalPayments({
  rows,
  loading,
  paidCount,
}: {
  rows?: Renewal[]
  loading: boolean
  paidCount?: number
}) {
  const { t, num, money } = useT()
  const status = useStatus()
  const renew = useRenew()
  const [search, setSearch] = useState("")
  const [area, setArea] = useState(ALL)
  const [limit, setLimit] = useState(PAGE)
  const query = useDeferredValue(search.trim().toLowerCase())

  const all = rows ?? []
  const areas = useMemo(
    () => [...new Set(all.map((r) => r.area).filter(Boolean))].sort(),
    [all],
  )
  const list = useMemo(
    () =>
      all.filter(
        (r) =>
          (area === ALL || r.area === area) &&
          (!query || `${r.name} ${r.username} ${r.phone}`.toLowerCase().includes(query)),
      ),
    [all, area, query],
  )

  const owed = (r: Renewal) => Number(r.package?.price) || 0
  const expired = list.filter((r) => r.days_left !== null && r.days_left < 0).length
  const total = list.reduce((s, r) => s + owed(r), 0)
  const shown = list.slice(0, limit)

  const searchBox = (className: string) => (
    <InputGroup className={className}>
      <InputGroupInput
        placeholder={t("pay.search")}
        value={search}
        onChange={(e) => {
          setSearch(e.target.value)
          setLimit(PAGE)
        }}
      />
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
    </InputGroup>
  )

  const row = (r: Renewal) => {
    const s = status(r)
    const tel = telHref(r.phone)
    return (
      <div
        key={r.id}
        className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 px-3 py-3 md:grid-cols-[minmax(10rem,16rem)_1fr_auto_auto_auto] md:gap-4 md:px-4"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar className="size-10 rounded-xl md:hidden">
            <AvatarImage src={generateAvatarUrl(r.username || r.name)} />
            <AvatarFallback>{(r.name || "?").charAt(0)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="truncate font-semibold">{r.name || r.username}</div>
            <div className="truncate text-muted-foreground text-xs">
              {[r.username, r.area].filter(Boolean).join(" · ")}
            </div>
          </div>
        </div>
        <div className="order-3 flex items-center gap-1.5 md:order-none">
          <span
            className={cn(
              "inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] leading-4",
              TONE[s.tone],
            )}
          >
            {s.text}
          </span>
          {!r.is_active && (
            <span className="rounded-full border border-red-500/40 px-2 py-0.5 text-[11px] text-red-600 leading-4 dark:text-red-400">
              {t("pay.switchedOff")}
            </span>
          )}
        </div>
        <div className="text-right font-bold tabular-nums md:text-left">
          {money(owed(r))}
        </div>
        <div className="order-4 flex items-center gap-2 md:contents">
          {tel ? (
            <a
              href={tel}
              aria-label={`Call ${r.name}`}
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 active:bg-emerald-500/25 dark:text-emerald-400"
            >
              <Phone className="size-4" />
            </a>
          ) : (
            <span className="size-9" />
          )}
          <Button size="sm" onClick={() => renew(r)}>
            {t("pay.renew")}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="hidden md:block">
        <PaymentsHeader
          subtitle={`${t("pay.renewAll")} · ${t("pay.dueCustomers", { n: num(list.length) })}`}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1 md:flex-none">
          {searchBox("h-10 md:h-9 md:w-56")}
        </div>
        <div className="hidden md:block">
          <PaymentsTabs paidCount={paidCount} dueCount={all.length} />
        </div>
        {areas.length > 0 && (
          <div className="md:ml-auto">
            <Select
              value={area}
              onValueChange={(v) => {
                setArea(v)
                setLimit(PAGE)
              }}
            >
              <SelectTrigger size="sm" className="h-9">
                <span className="text-muted-foreground">{t("pay.area")}:</span>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{t("pay.everyone")}</SelectItem>
                {areas.map((a) => (
                  <SelectItem key={a} value={a}>
                    {a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>
      <div className="md:hidden">
        <PaymentsTabs pills paidCount={paidCount} dueCount={all.length} />
      </div>

      <div className="divide-y rounded-md border pb-0">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse bg-muted/40" />
            ))
          : shown.map(row)}
        {!loading && list.length === 0 && (
          <p className="py-10 text-center text-muted-foreground text-sm">
            {t("pay.noRenewals")}
          </p>
        )}
      </div>

      {list.length > limit && <MoreButton onClick={() => setLimit((n) => n + PAGE)} />}

      <SummaryBar>
        <Stat label={t("pay.customersDue")} value={num(list.length)} tone="red" />
        <Stat label={t("pay.expiredCount")} value={num(expired)} align="center" />
        <Stat label={t("pay.toCollect")} value={money(total)} tone="red" align="right" />
      </SummaryBar>
    </>
  )
}
