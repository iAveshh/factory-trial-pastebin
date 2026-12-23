import { readFileSync } from "node:fs"
import { expect, test } from "vitest"
import { truncateForLog } from "../truncate.js"

test("truncateForLog shortens a string longer than max", () => {
  expect(truncateForLog("abcdef", 3)).toStrictEqual("abc...")
})

test("truncateForLog keeps a string of length max", () => {
  expect(truncateForLog("abc", 3)).toStrictEqual("abc")
})

test("truncateForLog keeps an empty string with max 0", () => {
  expect(truncateForLog("", 0)).toStrictEqual("")
})

// Measures the source file: coverage instrumentation makes truncateForLog.toString() much longer.
test("truncateForLog stays a small function", () => {
  const source = readFileSync(new URL("../truncate.ts", import.meta.url), "utf8")
  const start = source.indexOf("export function truncateForLog")
  expect(start).toBeGreaterThanOrEqual(0)
  expect(source.slice(start).length).toBeLessThan(200)
})
