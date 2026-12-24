import { describe, expect, test } from "vitest"
import { shortenMiddle } from "../shortenMiddle.js"

describe("shortenMiddle", () => {
  test("returns a text of at most max characters unchanged", () => {
    expect(shortenMiddle("", 3)).toStrictEqual("")
    expect(shortenMiddle("abc", 6)).toStrictEqual("abc")
    expect(shortenMiddle("abcdef", 6)).toStrictEqual("abcdef")
  })

  test("cuts a longer text in the middle to exactly max characters", () => {
    expect(shortenMiddle("abcdefgh", 7)).toStrictEqual("abc…fgh")
    expect(shortenMiddle("abcdefgh", 7)).toHaveLength(7)
    expect(shortenMiddle("abcd", 3)).toStrictEqual("a…d")
  })

  test("gives the start one more character than the end on an uneven split", () => {
    expect(shortenMiddle("abcdefgh", 6)).toStrictEqual("abc…gh")
  })

  test("throws a RangeError for a max below 3, even for a short text", () => {
    expect(() => shortenMiddle("abcdefgh", 2)).toThrow(RangeError)
    expect(() => shortenMiddle("a", 2)).toThrow(RangeError)
    expect(() => shortenMiddle("", 0)).toThrow(RangeError)
    expect(() => shortenMiddle("abc", -1)).toThrow(RangeError)
  })
})
