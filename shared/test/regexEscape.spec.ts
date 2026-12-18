import { expect, test } from "vitest"
import escapeStringRegexp from "escape-string-regexp"
import { PASSWD_SEP } from "../constants.js"

// The password separator has no special meaning in a regular expression.
test("PASSWD_SEP needs no escaping", () => {
  expect(escapeStringRegexp(PASSWD_SEP)).toStrictEqual(PASSWD_SEP)
})
