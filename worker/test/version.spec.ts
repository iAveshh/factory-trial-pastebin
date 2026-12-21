import pkg from "../../package.json"
import { expect, test } from "vitest"
import { createExecutionContext } from "cloudflare:test"
import { VERSION } from "../../shared/constants.js"
import { BASE_URL, workerFetch } from "./testUtils.js"

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/

test("VERSION is a plain semver string", () => {
  expect(VERSION).toMatch(SEMVER)
})

// The JSON import is used because the workers test pool cannot read files with node:fs.
test("VERSION equals the version in package.json", () => {
  expect(VERSION).toStrictEqual(pkg.version)
})

test("GET /version answers 200 with a no-store JSON body", async () => {
  const ctx = createExecutionContext()
  const resp = await workerFetch(ctx, new Request(`${BASE_URL}/version`))
  expect(resp.status).toStrictEqual(200)
  const text = await resp.text()
  expect(text).toStrictEqual('{"version":"1.0.0"}')
  const body = JSON.parse(text) as { version: string }
  expect(body.version).toStrictEqual(VERSION)
  expect(resp.headers.get("Cache-Control")).toStrictEqual("no-store")
  expect(resp.headers.get("Content-Type")).toStrictEqual("application/json")
})

test("GET /version ignores the query string", async () => {
  const ctx = createExecutionContext()
  const resp = await workerFetch(ctx, new Request(`${BASE_URL}/version?x=1`))
  expect(resp.status).toStrictEqual(200)
  expect(await resp.text()).toStrictEqual('{"version":"1.0.0"}')
})

test("only the exact /version pathname is special-cased", async () => {
  const ctx = createExecutionContext()
  const resp = await workerFetch(ctx, new Request(`${BASE_URL}/version/`))
  // baseline captured on the unchanged worker
  expect(resp.status).toStrictEqual(404)
  expect(await resp.text()).not.toStrictEqual('{"version":"1.0.0"}')
})

test("non-GET methods on /version keep their pre-change status codes", async () => {
  const ctx = createExecutionContext()
  // baseline captured on the unchanged worker: POST 400, PUT 400, DELETE 404, HEAD 404
  const expected: Record<string, number> = { POST: 400, PUT: 400, DELETE: 404, HEAD: 404 }
  for (const [method, status] of Object.entries(expected)) {
    const resp = await workerFetch(ctx, new Request(`${BASE_URL}/version`, { method }))
    expect(resp.status, method).toStrictEqual(status)
  }
})

test("the semver pattern rejects malformed versions", () => {
  for (const bad of ["1.0", "v1.0.0", "01.0.0", "1.0.0-rc.1"]) {
    expect(bad).not.toMatch(SEMVER)
  }
})
