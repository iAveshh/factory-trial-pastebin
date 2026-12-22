import { describe, expect, it } from "vitest"
import { formatDuration } from "../formatDuration.js"

describe("formatDuration", () => {
  it.each([
    [0, "0ms"],
    [250, "250ms"],
    [999, "999ms"],
    [999.9, "999ms"],
    [1000, "1s"],
    [1500, "1.5s"],
    [2000, "2s"],
    [1999, "1.9s"],
    [59999, "59.9s"],
    [60000, "1m 0s"],
    [119999, "1m 59s"],
    [125000, "2m 5s"],
    [3600000, "60m 0s"],
  ])("formats %s as %s", (ms, expected) => {
    expect(formatDuration(ms)).toBe(expected)
  })

  it.each([-1, NaN, Infinity, -Infinity])("throws a RangeError for %s", (ms) => {
    expect(() => formatDuration(ms)).toThrow(RangeError)
  })
})
