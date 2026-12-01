"use client"

import type { ColumnDef } from "@tanstack/react-table"
import { Phone } from "lucide-react"
import { useMemo, useState } from "react"
import { DataTableCardView } from "@/components/data-table/data-table-card-view"
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header"
import { DataTableSearch } from "@/components/data-table/data-table-search"
import { useDataTable } from "@/components/data-table/use-data-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useGetCustomerList } from "@/hooks/rq/use-customers-query"
import { useLastSeen, usePresence } from "@/hooks/rq/use-sessions-query"
import { formatLastSeen } from "@/lib/last-seen"
import { generateAvatarUrl, telHref } from "@/lib/utils"
import { useT } from "@/providers/locale-provider"
import type { Customer } from "@/types/customers"

type Row = Customer & { seenAt: string | null; reason: string }

/** Phone cards drawn at a time; a router restart can put hundreds of people on this list. */
const CARDS = 30

/** PPPoE customers who are not connected right now, the most recently dropped first. */
export function OfflineCustomers() {
  const { t, num, locale } = useT()
  const customers = useGetCustomerList()
  const presence = usePresence()
  const lastSeen = useLastSeen()

  const [cards, setCards] = useState(CARDS)
  // the live list carries a ticking uptime; only a change in *who* is connected should rebuild the rows
  // (otherwise the table jumps back to its first page every 30 seconds)
  const names = presence.data?.online
    ? Object.keys(presence.data.online).sort().join("\n")
    : null
  const seen = lastSeen.data?.users
  const rows = useMemo<Row[]>(() => {
    // without the live list nobody can be called offline
    if (names === null) return []
    const online = new Set(names.split("\n"))
    return (customers.data?.results ?? [])
      .filter(
        (c) => c.connection_type === "PPPoE" && c.username && !online.has(c.username),
      )
      .map((c) => ({
        ...c,
        seenAt: seen?.[c.username]?.at ?? null,
        reason: seen?.[c.username]?.reason ?? "",
      }))
      .sort((a, b) => (b.seenAt ?? "").localeCompare(a.seenAt ?? ""))
  }, [customers.data?.results, names, seen])

  const columns = useMemo<ColumnDef<Row>[]>(
    () => [
      {
        id: "customer",
        accessorFn: (c) => `${c.name} ${c.username} ${c.phone}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Customer" />
        ),
        cell: ({ row }) => (
          <div>
            <div className="font-medium">{row.original.name}</div>
            <div className="text-muted-foreground text-xs">{row.original.username}</div>
          </div>
        ),
      },
      {
        id: "phone",
        header: t("sessions.phone"),
        cell: ({ row }) => {
          const tel = telHref(row.original.phone)
          return tel ? (
            <a href={tel} className="inline-flex items-center gap-1.5 text-primary">
              <Phone className="size-3.5" />
              {row.original.phone}
            </a>
          ) : (
            "—"
          )
        },
      },
      {
        id: "seen",
        accessorFn: (c) => c.seenAt ?? "",
        header: t("sessions.lastOnline"),
        cell: ({ row }) => {
          if (!row.original.seenAt) return "—"
          const when = formatLastSeen(row.original.seenAt, locale)
          return (
            <div>
              <div className="font-medium">{when.ago}</div>
              <div className="text-muted-foreground text-xs">{when.exact}</div>
            </div>
          )
        },
      },
      {
        id: "reason",
        header: t("sessions.reason"),
        cell: ({ row }) => row.original.reason || "—",
      },
      {
        id: "status",
        header: t("common.status"),
        cell: ({ row }) =>
          row.original.is_active ? null : (
            <Badge variant="secondary">{t("sessions.disabled")}</Badge>
          ),
      },
    ],
    [t, locale],
  )

  const loading = customers.isLoading || presence.isLoading || lastSeen.isLoading
  const { table, render } = useDataTable({ columns, data: rows, loading })

  if (!loading && names === null) {
    return (
      <p className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
        {t("sessions.unreachable")}
      </p>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <DataTableSearch
          table={table}
          searchField="customer"
          placeholder={t("sessions.search")}
        />
        {!loading && (
          <p className="text-muted-foreground text-sm">
            {t("sessions.offlineCount", { n: num(rows.length) })}
            {(presence.data?.stale || lastSeen.data?.stale) &&
              ` · ${t("sessions.stale")}`}
          </p>
        )}
      </div>

      <div className="block md:hidden">
        <DataTableCardView
          loading={loading}
          table={table}
          limit={cards}
          mapRow={(row) => {
            const c = row.original
            const when = c.seenAt ? formatLastSeen(c.seenAt, locale) : null
            return {
              uid: c.uid,
              title: c.name,
              description: [c.username, c.phone].filter(Boolean).join(" · "),
              avatar: generateAvatarUrl(c.username || c.name),
              dot: { className: "bg-red-500", label: t("sessions.offline") },
              phone: c.phone,
              meta: (
                <>
                  <span className="text-xs">
                    {when ? `${when.ago} · ${when.exact}` : t("sessions.never")}
                  </span>
                  {!c.is_active && (
                    <Badge variant="secondary">{t("sessions.disabled")}</Badge>
                  )}
                </>
              ),
            }
          }}
        />
        {table.getFilteredRowModel().rows.length > cards && (
          <Button
            variant="outline"
            className="-mt-24 mb-24 w-full"
            onClick={() => setCards(cards + CARDS)}
          >
            {t("sessions.more")}
          </Button>
        )}
      </div>

      <div className="hidden md:block">{render}</div>
    </div>
  )
}
