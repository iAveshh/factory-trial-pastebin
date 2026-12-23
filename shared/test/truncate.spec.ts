import { expect, test } from "vitest"

const globalsBefore = Object.keys(globalThis)
const { truncateForLog } = await import("../truncate.js")
const globalsAfter = Object.keys(globalThis)

test("truncateForLog shortens a string longer than max", () => {
  expect(truncateForLog("abcdef", 3)).toStrictEqual("abc...")
})

test("truncateForLog keeps a string of length max", () => {
  expect(truncateForLog("abc", 3)).toStrictEqual("abc")
})

test("truncateForLog keeps an empty string with max 0", () => {
  expect(truncateForLog("", 0)).toStrictEqual("")
})

// The spec's design: no imports and no side effects.
test("loading truncate.ts has no side effects on the global scope", () => {
  expect(globalsAfter).toStrictEqual(globalsBefore)
})
