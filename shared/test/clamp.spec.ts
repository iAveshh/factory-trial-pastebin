import { readFileSync } from "node:fs"
import { expect, test } from "vitest"
import { clampNumber } from "../clamp.js"

test("clampNumber has a JSDoc @example with a call and its correct result", () => {
  const source = readFileSync(new URL("../clamp.ts", import.meta.url), "utf8")
  const doc = /\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*export function clampNumber\b/.exec(source)?.[1]
  const example = /@example[\s*]*clampNumber\((-?\d+), (-?\d+), (-?\d+)\) \/\/ returns (-?\d+)/.exec(doc ?? "")

  expect(example).not.toBeNull()
  const [value, min, max, result] = example!.slice(1).map(Number)
  expect(clampNumber(value, min, max)).toStrictEqual(result)
})

test("clampNumber returns a value inside the range unchanged", () => {
  expect(clampNumber(5, 1, 10)).toStrictEqual(5)
})

test("clampNumber returns min for a value below the range", () => {
  expect(clampNumber(-3, 1, 10)).toStrictEqual(1)
})

test("clampNumber returns max for a value above the range", () => {
  expect(clampNumber(42, 1, 10)).toStrictEqual(10)
})
