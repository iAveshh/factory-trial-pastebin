import { expect, test } from "vitest"
import { VERSION } from "../../shared/constants.js"

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/

test("VERSION is a plain semver string", () => {
  expect(VERSION).toMatch(SEMVER)
})

test("the semver pattern rejects malformed versions", () => {
  for (const bad of ["1.0", "v1.0.0", "01.0.0", "1.0.0-rc.1"]) {
    expect(bad).not.toMatch(SEMVER)
  }
})
