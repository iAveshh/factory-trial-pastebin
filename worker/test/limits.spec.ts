import { expect, test } from "vitest"
import { createExecutionContext, env } from "cloudflare:test"
import { parseExpiration, parseSize } from "../../shared/parsers.js"
import { BASE_URL, workerFetch } from "./testUtils.js"
import worker from "../index.js"

interface Limits {
  maxExpirationSeconds: number
  maxPasteBytes: number
}

test("GET /limits answers 200 with numeric limits and no-store JSON", async () => {
  const ctx = createExecutionContext()
  const resp = await workerFetch(ctx, new Request(`${BASE_URL}/limits`))
  expect(resp.status).toStrictEqual(200)
  expect(resp.headers.get("Content-Type")).toStrictEqual("application/json")
  expect(resp.headers.get("Cache-Control")).toStrictEqual("no-store")
  const body = JSON.parse(await resp.text()) as Limits
  expect(Object.keys(body).sort()).toStrictEqual(["maxExpirationSeconds", "maxPasteBytes"])
  expect(Number.isInteger(body.maxExpirationSeconds)).toBe(true)
  expect(Number.isInteger(body.maxPasteBytes)).toBe(true)
  expect(body.maxExpirationSeconds).toBeGreaterThan(0)
  expect(body.maxPasteBytes).toBeGreaterThan(0)
  expect(body.maxExpirationSeconds).toStrictEqual(parseExpiration(env.MAX_EXPIRATION))
  expect(body.maxPasteBytes).toStrictEqual(parseSize(env.R2_MAX_ALLOWED))
})

test("GET /limits follows a modified env", async () => {
  const ctx = createExecutionContext()
  const resp = await worker.fetch(
    new Request(`${BASE_URL}/limits`),
    { ...env, MAX_EXPIRATION: "2d", R2_MAX_ALLOWED: "1K" },
    ctx,
  )
  expect(resp.status).toStrictEqual(200)
  const body = JSON.parse(await resp.text()) as Limits
  expect(body.maxExpirationSeconds).toStrictEqual(parseExpiration("2d"))
  expect(body.maxPasteBytes).toStrictEqual(parseSize("1K"))
})

test("GET /limits answers 500 when a limit setting cannot be parsed", async () => {
  const bad = [
    { MAX_EXPIRATION: "garbage", R2_MAX_ALLOWED: "1K" },
    { MAX_EXPIRATION: "2d", R2_MAX_ALLOWED: "garbage" },
  ]
  for (const override of bad) {
    const ctx = createExecutionContext()
    const resp = await worker.fetch(new Request(`${BASE_URL}/limits`), { ...env, ...override }, ctx)
    expect(resp.status, JSON.stringify(override)).toStrictEqual(500)
    expect(await resp.text()).not.toContain("null")
  }
})

test("GET /limits ignores the query string", async () => {
  const ctx = createExecutionContext()
  const plain = await workerFetch(ctx, new Request(`${BASE_URL}/limits`))
  const withQuery = await workerFetch(ctx, new Request(`${BASE_URL}/limits?x=1`))
  expect(withQuery.status).toStrictEqual(200)
  expect(await withQuery.text()).toStrictEqual(await plain.text())
})

test("only the exact /limits pathname is special-cased", async () => {
  const ctx = createExecutionContext()
  const resp = await workerFetch(ctx, new Request(`${BASE_URL}/limits/`))
  // baseline captured on the unchanged worker
  expect(resp.status).toStrictEqual(404)
  expect(await resp.text()).not.toContain("maxPasteBytes")
})

test("non-GET methods on /limits keep their pre-change status codes", async () => {
  const ctx = createExecutionContext()
  // baseline captured on the unchanged worker
  const expected: Record<string, number> = { POST: 400, PUT: 400, DELETE: 404, HEAD: 404 }
  for (const [method, status] of Object.entries(expected)) {
    const resp = await workerFetch(ctx, new Request(`${BASE_URL}/limits`, { method }))
    expect(resp.status, method).toStrictEqual(status)
  }
})
