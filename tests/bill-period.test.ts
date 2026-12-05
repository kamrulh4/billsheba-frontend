import { describe, expect, it } from "vitest"
import { billTone, matchPreset, presetRange, rangeLabel } from "@/lib/bill-period"

const dec6 = new Date(2026, 11, 6, 10, 30)

describe("billTone", () => {
  it("compares the bill's month with the reference month, across years", () => {
    expect(billTone("JANUARY", 2027, dec6)).toBe("ahead")
    expect(billTone("DECEMBER", 2026, dec6)).toBe("current")
    expect(billTone("NOVEMBER", 2026, dec6)).toBe("behind")
    expect(billTone("DECEMBER", 2025, dec6)).toBe("behind")
  })
})

describe("presetRange", () => {
  it("this month runs from the 1st to the last day", () => {
    expect(presetRange("month", dec6)).toEqual({
      start_date: "2026-12-01",
      end_date: "2026-12-31",
    })
  })
  it("last month and the last 7 days", () => {
    expect(presetRange("lastMonth", dec6)).toEqual({
      start_date: "2026-11-01",
      end_date: "2026-11-30",
    })
    expect(presetRange("week", dec6)).toEqual({
      start_date: "2026-11-30",
      end_date: "2026-12-06",
    })
  })
  it("knows which preset a range is", () => {
    expect(matchPreset(presetRange("today", dec6), dec6)).toBe("today")
    expect(matchPreset({ start_date: "2026-12-02", end_date: "2026-12-03" }, dec6)).toBe(
      undefined,
    )
  })
})

describe("rangeLabel", () => {
  it("shows the year once", () => {
    expect(rangeLabel(presetRange("month", dec6), "en")).toBe("1 Dec – 31 Dec 2026")
    expect(rangeLabel({ start_date: "2026-12-20", end_date: "2027-01-05" }, "en")).toBe(
      "20 Dec 2026 – 5 Jan 2027",
    )
  })
})
