"use client"

import { bn } from "date-fns/locale"
import { CalendarIcon, Check, ChevronDown, ChevronRight } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  type DayRange,
  fromIsoDay,
  isoDay,
  matchPreset,
  presetRange,
  type RangePreset,
  rangeLabel,
} from "@/lib/bill-period"
import { cn } from "@/lib/utils"
import { useT } from "@/providers/locale-provider"

const PRESETS: {
  value: RangePreset
  key: "pay.today" | "pay.week" | "pay.month" | "pay.lastMonth"
}[] = [
  { value: "today", key: "pay.today" },
  { value: "week", key: "pay.week" },
  { value: "month", key: "pay.month" },
  { value: "lastMonth", key: "pay.lastMonth" },
]

/**
 * One calendar for a range of days: the first click sets the start, the second the end.
 * Quick picks on the side apply at once.
 */
export function DateRangePicker({
  value,
  onChange,
  variant = "button",
}: {
  value: DayRange
  onChange: (range: DayRange) => void
  /** "row": the full-width blue bar on a phone. */
  variant?: "button" | "row"
}) {
  const { t, locale } = useT()
  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState<Date>(fromIsoDay(value.start_date))
  const [to, setTo] = useState<Date | undefined>(fromIsoDay(value.end_date))
  const [month, setMonth] = useState<Date>(fromIsoDay(value.start_date))
  const preset = matchPreset(value)
  const label = rangeLabel(value, locale)

  const openWith = (next: boolean) => {
    if (next) {
      setFrom(fromIsoDay(value.start_date))
      setTo(fromIsoDay(value.end_date))
      setMonth(fromIsoDay(value.start_date))
    }
    setOpen(next)
  }

  const pick = (day: Date) => {
    // a start is waiting for its end: the second click closes the range (either way round)
    if (to === undefined) {
      setTo(day < from ? from : day)
      if (day < from) setFrom(day)
      return
    }
    setFrom(day)
    setTo(undefined)
  }

  const apply = (range: DayRange) => {
    onChange(range)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={openWith}>
      <PopoverTrigger asChild>
        {variant === "row" ? (
          <button
            type="button"
            className="flex h-10 w-full items-center gap-2 rounded-xl border border-blue-500/40 bg-blue-500/10 px-3 text-left text-blue-700 text-sm dark:text-blue-300"
          >
            <CalendarIcon className="size-4" />
            <span className="flex-1 truncate font-medium">{label}</span>
            <span className="flex items-center text-xs">
              {t("pay.change")}
              <ChevronRight className="size-3.5" />
            </span>
          </button>
        ) : (
          <Button
            variant="outline"
            className="h-9 border-blue-500/40 bg-blue-500/5 text-blue-700 dark:text-blue-300"
          >
            <CalendarIcon />
            {label}
            <ChevronDown className="opacity-60" />
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="flex w-auto max-w-[calc(100vw-1rem)] flex-col p-0 sm:flex-row"
      >
        <div className="flex gap-1 overflow-x-auto border-b p-2 sm:flex-col sm:border-r sm:border-b-0">
          {PRESETS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => apply(presetRange(item.value))}
              className={cn(
                "flex shrink-0 items-center justify-between gap-3 rounded-md px-3 py-1.5 text-left text-sm hover:bg-muted",
                preset === item.value && "bg-muted font-semibold",
              )}
            >
              {t(item.key)}
              {preset === item.value && <Check className="size-3.5" />}
            </button>
          ))}
          <span
            className={cn(
              "shrink-0 rounded-md px-3 py-1.5 text-muted-foreground text-sm",
              !preset && "bg-muted font-semibold text-foreground",
            )}
          >
            {t("pay.custom")}
          </span>
        </div>
        <div className="p-2">
          <Calendar
            mode="range"
            locale={locale === "bn" ? bn : undefined}
            month={month}
            onMonthChange={setMonth}
            selected={{ from, to }}
            onSelect={(_range, day) => pick(day)}
          />
          <div className="flex items-center justify-between gap-2 px-1 pt-1">
            <span className="text-muted-foreground text-xs">{t("pay.rangeHint")}</span>
            <Button
              size="sm"
              disabled={!to}
              onClick={() =>
                to && apply({ start_date: isoDay(from), end_date: isoDay(to) })
              }
            >
              {t("pay.ok")}
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
