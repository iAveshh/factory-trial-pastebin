import { expect, test } from "vitest"
import { createExecutionContext } from "cloudflare:test"
import { BASE_URL, workerFetch } from "./testUtils.js"

test("GET /ping answers 200 pong with no-store text headers", async () => {
  const ctx = createExecutionContext()
  const resp = await workerFetch(ctx, new Request(`${BASE_URL}/ping`))
  expect(resp.status).toStrictEqual(200)
  expect(await resp.text()).toStrictEqual("pong")
  expect(resp.headers.get("Content-Type")).toStrictEqual("text/plain;charset=UTF-8")
  expect(resp.headers.get("Cache-Control")).toStrictEqual("no-store")
})

test("GET /ping ignores the query string", async () => {
  const ctx = createExecutionContext()
  const resp = await workerFetch(ctx, new Request(`${BASE_URL}/ping?x=1`))
  expect(resp.status).toStrictEqual(200)
  expect(await resp.text()).toStrictEqual("pong")
  expect(resp.headers.get("Content-Type")).toStrictEqual("text/plain;charset=UTF-8")
  expect(resp.headers.get("Cache-Control")).toStrictEqual("no-store")
})

test("/health and /version are unchanged", async () => {
  const ctx = createExecutionContext()
  const health = await workerFetch(ctx, new Request(`${BASE_URL}/health`))
  expect(health.status).toStrictEqual(200)
  expect(((await health.json()) as { status: string }).status).toStrictEqual("ok")
  const version = await workerFetch(ctx, new Request(`${BASE_URL}/version`))
  expect(await version.text()).toStrictEqual('{"version":"1.0.0"}')
})
