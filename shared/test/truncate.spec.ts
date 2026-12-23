import { expect, test } from "vitest"

// A coverage run adds its own counter global when an instrumented module loads.
const globalNames = () => Object.keys(globalThis).filter((name) => name !== "__VITEST_COVERAGE__")

const globalsBefore = globalNames()
const { truncateForLog } = await import("../truncate.js")
const globalsAfter = globalNames()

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
