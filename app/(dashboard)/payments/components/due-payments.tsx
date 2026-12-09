"use client"

import { CalendarOff, Download, Phone, SearchIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useDeferredValue, useMemo, useState } from "react"
import { FilterButton, FilterSheet, MoreMenu } from "@/components/data-table/mobile-ui"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { billKey } from "@/lib/bill-period"
import { useCan } from "@/lib/permissions"
import { cn, generateAvatarUrl, telHref } from "@/lib/utils"
import { useT } from "@/providers/locale-provider"
import type { Customer, Payment } from "@/types/payments"
import { downloadPaymentsCsv } from "../data/export-csv"
import {
  BillChip,
  MoreButton,
  PaymentsHeader,
  PaymentsTabs,
  Stat,
  SummaryBar,
  useCollect,
} from "./payments-parts"

const PAGE = 50
const ALL = "__all"

export type DueGroup = {
  customer: Customer
  /** Oldest first, so the last one is the newest bill. */
  bills: Payment[]
  /** Still owed over all of them. */
  due: number
  /** Already given towards them (part payments). */
  given: number
}

export type DueSummary = { groups: DueGroup[]; total: number; bills: number }

const left = (b: Payment) =>
  Math.max(0, Number(b.bill_amount) - Number(b.discount || 0) - Number(b.amount || 0))

/** Bills still owed, one entry per customer. */
export function groupDue(rows: Payment[] = []): DueSummary {
  const byCustomer = new Map<number, DueGroup>()
  let total = 0
  for (const bill of rows) {
    const owed = left(bill)
    total += owed
    let group = byCustomer.get(bill.customer.id)
    if (!group) {
      group = { customer: bill.customer, bills: [], due: 0, given: 0 }
      byCustomer.set(bill.customer.id, group)
    }
    group.bills.push(bill)
    group.due += owed
    group.given += Number(bill.amount) || 0
  }
  for (const group of byCustomer.values()) {
    group.bills.sort(
      (a, b) =>
        billKey(a.billing_month, a.billing_year) -
        billKey(b.billing_month, b.billing_year),
    )
  }
  return { groups: [...byCustomer.values()], total, bills: rows.length }
}

type Sort = "due" | "months" | "name"

export function DuePayments({
  summary,
  loading,
  paidCount,
}: {
  summary: DueSummary
  loading: boolean
  paidCount?: number
}) {
  const { t, num, money } = useT()
  const { manage } = useCan()
  const collect = useCollect()
  const router = useRouter()
  const open = (g: DueGroup) => router.push(`/payments/due/${g.customer.id}`)
  const [search, setSearch] = useState("")
  const [area, setArea] = useState(ALL)
  const [sort, setSort] = useState<Sort>("due")
  const [limit, setLimit] = useState(PAGE)
  const [sheet, setSheet] = useState(false)
  const query = useDeferredValue(search.trim().toLowerCase())

  const areas = useMemo(
    () =>
      [
        ...new Set(
          summary.groups.map((g) => g.customer.area).filter(Boolean) as string[],
        ),
      ].sort(),
    [summary.groups],
  )

  const list = useMemo(() => {
    const found = summary.groups.filter(
      (g) =>
        (area === ALL || g.customer.area === area) &&
        (!query ||
          `${g.customer.name} ${g.customer.username} ${g.customer.phone}`
            .toLowerCase()
            .includes(query)),
    )
    const order: Record<Sort, (a: DueGroup, b: DueGroup) => number> = {
      due: (a, b) => b.due - a.due,
      months: (a, b) => b.bills.length - a.bills.length || b.due - a.due,
      name: (a, b) => (a.customer.name || "").localeCompare(b.customer.name || ""),
    }
    return found.sort(order[sort])
  }, [summary.groups, area, query, sort])

  const total = list.reduce((s, g) => s + g.due, 0)
  const bills = list.reduce((s, g) => s + g.bills.length, 0)
  const subtitle = `${t("pay.allDue")} · ${t("pay.dueCustomers", { n: num(list.length) })} · ${t("pay.dueBills", { n: num(bills) })}`
  const exportRows = () => downloadPaymentsCsv(list.flatMap((g) => g.bills))
  const now = new Date()

  const sorts: { value: Sort; label: string }[] = [
    { value: "due", label: t("pay.sortDue") },
    { value: "months", label: t("pay.sortMonths") },
    { value: "name", label: t("pay.sortName") },
  ]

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

  const chips = (g: DueGroup) => (
    <>
      {g.bills.map((b) => (
        <BillChip key={b.id} bill={b} at={now} tag={false} />
      ))}
      {g.given > 0 && (
        <span className="text-muted-foreground text-xs">
          {t("pay.partial", { paid: num(g.given), left: num(g.due) })}
        </span>
      )}
    </>
  )

  const call = (g: DueGroup) => {
    const tel = telHref(g.customer.phone)
    if (!tel) return <span className="size-9" />
    return (
      <a
        href={tel}
        aria-label={`Call ${g.customer.name}`}
        onClick={(e) => e.stopPropagation()}
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 active:bg-emerald-500/25 dark:text-emerald-400"
      >
        <Phone className="size-4" />
      </a>
    )
  }

  const totals = (g: DueGroup) => (
    <div className="text-right">
      <div className="font-bold text-red-600 tabular-nums dark:text-red-400">
        {money(g.due)}
      </div>
      <div className="text-red-600/80 text-xs dark:text-red-400/80">
        {t("pay.months", { n: num(g.bills.length) })}
      </div>
    </div>
  )

  const who = (g: DueGroup) => (
    <div className="min-w-0">
      <Link
        href={`/payments/due/${g.customer.id}`}
        className="block truncate font-semibold hover:underline"
      >
        {g.customer.name || g.customer.username}
      </Link>
      <div className="truncate text-muted-foreground text-xs">
        {[g.customer.username, g.customer.area].filter(Boolean).join(" · ")}
      </div>
    </div>
  )

  const shown = list.slice(0, limit)

  return (
    <>
      {/* desktop */}
      <div className="hidden space-y-3 md:block">
        <PaymentsHeader subtitle={subtitle} onExport={exportRows} />
        <div className="flex flex-wrap items-center gap-2">
          {searchBox("h-9 w-56")}
          <PaymentsTabs paidCount={paidCount} dueCount={summary.groups.length} />
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            {areas.length > 0 && (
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
            )}
            <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
              <SelectTrigger size="sm" className="h-9">
                <span className="text-muted-foreground">{t("pay.sort")}:</span>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {sorts.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="flex h-9 items-center gap-1.5 rounded-md border border-dashed px-3 text-muted-foreground text-sm">
              <CalendarOff className="size-4" />
              {t("pay.noDates")}
            </span>
          </div>
        </div>
        <div className="divide-y rounded-md border">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-16 animate-pulse bg-muted/40" />
              ))
            : shown.map((g) => (
                <div
                  key={g.customer.id}
                  onClick={() => open(g)}
                  className="grid cursor-pointer grid-cols-[minmax(10rem,14rem)_1fr_auto_auto_auto] items-center gap-4 px-4 py-3 hover:bg-muted/40"
                >
                  {who(g)}
                  <div className="flex flex-wrap items-center gap-1">{chips(g)}</div>
                  {totals(g)}
                  {call(g)}
                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      collect(g.bills[g.bills.length - 1])
                    }}
                  >
                    {t("pay.collect")}
                  </Button>
                </div>
              ))}
          {!loading && list.length === 0 && (
            <p className="py-10 text-center text-muted-foreground text-sm">
              {t("pay.nothingDue")}
            </p>
          )}
        </div>
      </div>

      {/* phone */}
      <div className="space-y-2.5 md:hidden">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">{searchBox("h-10 rounded-xl")}</div>
          <FilterButton
            count={(area !== ALL ? 1 : 0) + (sort !== "due" ? 1 : 0)}
            onClick={() => setSheet(true)}
          />
          {manage && (
            <MoreMenu>
              <DropdownMenuItem className="py-2.5" onSelect={exportRows}>
                <Download />
                {t("pay.export")}
              </DropdownMenuItem>
            </MoreMenu>
          )}
        </div>
        <PaymentsTabs pills paidCount={paidCount} dueCount={summary.groups.length} />
        <FilterSheet
          open={sheet}
          onOpenChange={setSheet}
          onReset={() => {
            setArea(ALL)
            setSort("due")
          }}
          resultCount={list.length}
        >
          {areas.length > 0 && (
            <Chips
              label={t("pay.area")}
              value={area}
              onChange={(v) => {
                setArea(v)
                setLimit(PAGE)
              }}
              options={[
                { value: ALL, label: t("pay.everyone") },
                ...areas.map((a) => ({ value: a, label: a })),
              ]}
            />
          )}
          <Chips
            label={t("pay.sort")}
            value={sort}
            onChange={(v) => setSort(v as Sort)}
            options={sorts}
          />
        </FilterSheet>
        <div className="flex flex-col gap-2 pb-28">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-32 animate-pulse rounded-2xl border bg-muted/40"
                />
              ))
            : shown.map((g) => (
                <div
                  key={g.customer.id}
                  onClick={() => open(g)}
                  className="cursor-pointer space-y-2.5 rounded-2xl border bg-card p-3 active:bg-muted/40"
                >
                  <div className="flex items-start gap-2.5">
                    <Avatar className="size-11 rounded-xl">
                      <AvatarImage
                        src={generateAvatarUrl(g.customer.username || g.customer.name)}
                      />
                      <AvatarFallback>
                        {(g.customer.name || "?").charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">{who(g)}</div>
                    {totals(g)}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">{chips(g)}</div>
                  <div className="flex items-center gap-2">
                    {call(g)}
                    <Button
                      className="h-10 flex-1 rounded-xl"
                      onClick={(e) => {
                        e.stopPropagation()
                        collect(g.bills[g.bills.length - 1])
                      }}
                    >
                      {t("pay.collect")}
                    </Button>
                  </div>
                </div>
              ))}
          {!loading && list.length === 0 && (
            <p className="py-6 text-center text-muted-foreground text-sm">
              {t("pay.nothingDue")}
            </p>
          )}
        </div>
      </div>

      {list.length > limit && <MoreButton onClick={() => setLimit((n) => n + PAGE)} />}

      <SummaryBar>
        <Stat label={t("pay.customersDue")} value={num(list.length)} tone="red" />
        <Stat label={t("pay.bills")} value={num(bills)} align="center" />
        <Stat label={t("pay.totalDue")} value={money(total)} tone="red" align="right" />
      </SummaryBar>
    </>
  )
}

function Chips({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
}) {
  return (
    <div>
      <div className="mb-2 font-medium text-muted-foreground text-xs uppercase tracking-wide">
        {label}
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
              value === o.value
                ? "border-primary bg-primary/15 text-primary"
                : "text-foreground",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}
