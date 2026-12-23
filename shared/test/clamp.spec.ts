import { expect, test } from "vitest"
import { clampNumber } from "../clamp.js"

test("clampNumber returns a value inside the range unchanged", () => {
  expect(clampNumber(5, 1, 10)).toStrictEqual(5)
})

test("clampNumber returns min for a value below the range", () => {
  expect(clampNumber(-3, 1, 10)).toStrictEqual(1)
})

test("clampNumber returns max for a value above the range", () => {
  expect(clampNumber(42, 1, 10)).toStrictEqual(10)
})
