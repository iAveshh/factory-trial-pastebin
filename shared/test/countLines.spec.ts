import { expect, test } from "vitest"
import { countLines } from "../countLines.js"

test("the empty string has no lines", () => {
  expect(countLines("")).toStrictEqual(0)
})

test("one newline at the end does not start a new line", () => {
  expect(countLines("a")).toStrictEqual(1)
  expect(countLines("a\n")).toStrictEqual(1)
})

test("each newline between text separates lines, including empty ones", () => {
  expect(countLines("a\nb")).toStrictEqual(2)
  expect(countLines("a\n\nb")).toStrictEqual(3)
})

test("CRLF counts as one line break", () => {
  expect(countLines("a\r\nb\r\n")).toStrictEqual(2)
})

test("only LF breaks a line, and only one trailing LF is absorbed", () => {
  expect(countLines("a\rb")).toStrictEqual(1)
  expect(countLines("\n")).toStrictEqual(1)
  expect(countLines("a\n\n")).toStrictEqual(2)
})
