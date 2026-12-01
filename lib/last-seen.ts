import type { Locale } from "@/lib/i18n"

const STEPS = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["day", 86_400],
  ["hour", 3600],
  ["minute", 60],
] as const

/** "2 hours ago" and "1 Dec, 3:20 PM" for a router timestamp such as 2026-12-01T15:20:00. */
export function formatLastSeen(at: string, locale: Locale, now = Date.now()) {
  const tag = locale === "bn" ? "bn-BD" : "en-GB"
  const date = new Date(at)
  // a router clock running a little ahead must not read as "in 3 minutes"
  const seconds = Math.max(0, (now - date.getTime()) / 1000)
  const [unit, size] = STEPS.find(([, size]) => seconds >= size) ?? STEPS[4]
  const ago = new Intl.RelativeTimeFormat(tag, { numeric: "always" }).format(
    -Math.floor(seconds / size),
    unit,
  )
  // for a list row: the clock time for today, otherwise the day it dropped
  const today = date.toDateString() === new Date(now).toDateString()
  const stamp = today
    ? date.toLocaleTimeString(tag, { hour: "numeric", minute: "2-digit", hour12: true })
    : date.toLocaleDateString(tag, {
        day: "numeric",
        month: "short",
        year: date.getFullYear() === new Date(now).getFullYear() ? undefined : "numeric",
      })
  return {
    ago,
    short: `${ago} · ${stamp}`,
    exact: date.toLocaleString(tag, {
      day: "numeric",
      month: "short",
      year: date.getFullYear() === new Date(now).getFullYear() ? undefined : "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }),
  }
}
