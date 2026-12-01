import { describe, expect, it } from "vitest"
import { formatLastSeen } from "@/lib/last-seen"

const now = new Date("2026-12-01T18:00:00").getTime()

describe("formatLastSeen", () => {
  it("picks the largest whole unit", () => {
    expect(formatLastSeen("2026-12-01T15:20:00", "en", now).ago).toBe("2 hours ago")
    expect(formatLastSeen("2026-11-28T09:05:00", "en", now).ago).toBe("3 days ago")
  })
  it("adds the time for today and the date for older days", () => {
    expect(formatLastSeen("2026-12-01T15:20:00", "en", now).short).toBe(
      "2 hours ago · 3:20 pm",
    )
    expect(formatLastSeen("2026-11-05T09:56:00", "en", now).short).toBe(
      "26 days ago · 5 Nov",
    )
  })
  it("never points to the future", () => {
    expect(formatLastSeen("2026-12-01T18:03:00", "en", now).ago).toBe("0 minutes ago")
  })
  it("shows the year only when it differs", () => {
    expect(formatLastSeen("2025-12-01T15:20:00", "en", now).exact).toContain("2025")
    expect(formatLastSeen("2026-11-28T09:05:00", "en", now).exact).not.toContain("2026")
  })
})
