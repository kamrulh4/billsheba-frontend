import type { Locale } from "@/lib/i18n"

const MONTHS = [
  "JANUARY",
  "FEBRUARY",
  "MARCH",
  "APRIL",
  "MAY",
  "JUNE",
  "JULY",
  "AUGUST",
  "SEPTEMBER",
  "OCTOBER",
  "NOVEMBER",
  "DECEMBER",
]

const tag = (locale: Locale) => (locale === "bn" ? "bn-BD" : "en-GB")

/** What a customer's package costs a month, as the text an amount box takes ("" when there is none). */
export function packagePrice(customer?: {
  package?: { price?: string | number } | null
}) {
  const price = Number(customer?.package?.price)
  return price > 0 ? String(price) : ""
}

/** A bill's month as a number that sorts: 2026 DECEMBER -> 2026*12 + 11. */
export function billKey(month: string, year: number | string) {
  return Number(year) * 12 + Math.max(0, MONTHS.indexOf(month))
}

/**
 * How a bill's month stands against a reference month (the month the money was taken in, or
 * this month for a bill still owed): paid ahead, the same month, or an old month.
 */
export function billTone(month: string, year: number | string, ref: Date) {
  const diff = billKey(month, year) - (ref.getFullYear() * 12 + ref.getMonth())
  return diff > 0 ? "ahead" : diff === 0 ? "current" : "behind"
}

/** "Dec 2026" / "ডিসে ২০২৬". */
export function billLabel(month: string, year: number | string, locale: Locale) {
  const index = MONTHS.indexOf(month)
  if (index < 0 || !year) return month
  return new Date(Number(year), index, 1).toLocaleDateString(tag(locale), {
    month: "short",
    year: "numeric",
  })
}

/** A local calendar day as YYYY-MM-DD (what the server's start_date / end_date expect). */
export function isoDay(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** YYYY-MM-DD back to a local date (new Date("2026-12-01") would be midnight UTC). */
export function fromIsoDay(value: string) {
  const [y, m, d] = value.split("-").map(Number)
  return new Date(y, m - 1, d)
}

export type DayRange = { start_date: string; end_date: string }

export type RangePreset = "today" | "week" | "month" | "lastMonth"

/** The quick picks next to the calendar. "This month" runs to its last day, not just today. */
export function presetRange(preset: RangePreset, now = new Date()): DayRange {
  const y = now.getFullYear()
  const m = now.getMonth()
  const d = now.getDate()
  const range = (from: Date, to: Date) => ({
    start_date: isoDay(from),
    end_date: isoDay(to),
  })
  switch (preset) {
    case "today":
      return range(now, now)
    case "week":
      return range(new Date(y, m, d - 6), now)
    case "month":
      return range(new Date(y, m, 1), new Date(y, m + 1, 0))
    case "lastMonth":
      return range(new Date(y, m - 1, 1), new Date(y, m, 0))
  }
}

/** Which quick pick a range is, if any. */
export function matchPreset(range: DayRange, now = new Date()) {
  return (["today", "week", "month", "lastMonth"] as const).find((preset) => {
    const other = presetRange(preset, now)
    return other.start_date === range.start_date && other.end_date === range.end_date
  })
}

/** "1 Dec – 31 Dec 2026"; the year shows once when both ends share it. */
export function rangeLabel(range: DayRange, locale: Locale) {
  const from = fromIsoDay(range.start_date)
  const to = fromIsoDay(range.end_date)
  const sameYear = from.getFullYear() === to.getFullYear()
  const fmt = (d: Date, year: boolean) =>
    d.toLocaleDateString(tag(locale), {
      day: "numeric",
      month: "short",
      year: year ? "numeric" : undefined,
    })
  if (range.start_date === range.end_date) return fmt(from, true)
  return `${fmt(from, !sameYear)} – ${fmt(to, true)}`
}
