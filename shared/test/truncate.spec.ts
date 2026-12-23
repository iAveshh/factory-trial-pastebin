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

test("truncateForLog stays a small function", () => {
  expect(truncateForLog.toString().length).toBeLessThan(200)
})
