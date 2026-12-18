import { expect, test } from "vitest"
import { createExecutionContext } from "cloudflare:test"
import { BASE_URL, workerFetch } from "./testUtils.js"
import { VERSION } from "../../shared/constants.js"

const HEALTH_BODY = JSON.stringify({ status: "ok", version: VERSION })

test("GET /health answers 200 with a no-store JSON body", async () => {
  const ctx = createExecutionContext()
  const resp = await workerFetch(ctx, new Request(`${BASE_URL}/health`))
  expect(resp.status).toStrictEqual(200)
  expect(await resp.text()).toStrictEqual(HEALTH_BODY)
  expect(resp.headers.get("Cache-Control")).toStrictEqual("no-store")
  expect(resp.headers.get("Content-Type")).toStrictEqual("application/json")
})

test("GET /health ignores the query string", async () => {
  const ctx = createExecutionContext()
  const resp = await workerFetch(ctx, new Request(`${BASE_URL}/health?x=1`))
  expect(resp.status).toStrictEqual(200)
  expect(await resp.text()).toStrictEqual(HEALTH_BODY)
})

test("only the exact /health pathname is special-cased", async () => {
  const ctx = createExecutionContext()
  for (const path of ["/health/", "/healthz"]) {
    const resp = await workerFetch(ctx, new Request(`${BASE_URL}${path}`))
    expect(await resp.text()).not.toStrictEqual(HEALTH_BODY)
  }
})

test("non-GET methods on /health keep their pre-change status codes", async () => {
  const ctx = createExecutionContext()
  // baseline captured on the unchanged worker: POST 400, PUT 400, DELETE 404
  const expected: Record<string, number> = { POST: 400, PUT: 400, DELETE: 404 }
  for (const [method, status] of Object.entries(expected)) {
    const resp = await workerFetch(ctx, new Request(`${BASE_URL}/health`, { method }))
    expect(resp.status, method).toStrictEqual(status)
  }
})
