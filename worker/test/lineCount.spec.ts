import { expect, test, vi } from "vitest"
import { createExecutionContext, env } from "cloudflare:test"
import { BASE_URL, workerFetch } from "./testUtils.js"

const LIMIT = 1048576

async function post(body: BodyInit | null, path = "/api/line-count", init: RequestInit = {}) {
  const ctx = createExecutionContext()
  return await workerFetch(ctx, new Request(`${BASE_URL}${path}`, { method: "POST", body, ...init }))
}

test("counts lines", async () => {
  const cases: [string, number][] = [
    ["a\nb", 2],
    ["a\nb\n", 2],
    ["", 0],
    ["a\r\nb\r\n", 2],
    ["\n", 1],
    ["\n\n", 2],
    ["é\n日本\n", 2],
  ]
  for (const [body, lines] of cases) {
    const resp = await post(body)
    expect(resp.status, JSON.stringify(body)).toStrictEqual(200)
    expect(await resp.text()).toStrictEqual(JSON.stringify({ lines }))
  }
})

test("sets JSON, no-store and CORS headers", async () => {
  const resp = await post("a\nb")
  expect(resp.headers.get("Content-Type")).toStrictEqual("application/json")
  expect(resp.headers.get("Cache-Control")).toStrictEqual("no-store")
  expect(resp.headers.get("Access-Control-Allow-Origin")).toStrictEqual("*")
})

test("accepts exactly the size limit", async () => {
  const resp = await post("a".repeat(LIMIT))
  expect(resp.status).toStrictEqual(200)
  expect(await resp.text()).toStrictEqual(JSON.stringify({ lines: 1 }))
})

test("rejects a body over the limit with Content-Length", async () => {
  const resp = await post("a".repeat(LIMIT + 1))
  expect(resp.status).toStrictEqual(413)
  expect(await resp.text()).toMatch(/^Error 413:/)
  expect(resp.headers.get("Access-Control-Allow-Origin")).toStrictEqual("*")
})

test("rejects a streamed body over the limit", async () => {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new Uint8Array(LIMIT).fill(97))
      controller.enqueue(new Uint8Array([97]))
      controller.close()
    },
  })
  const resp = await post(stream, "/api/line-count", { duplex: "half" } as RequestInit)
  expect(resp.status).toStrictEqual(413)
  expect(await resp.text()).toMatch(/^Error 413:/)
})

test("GET is not answered with a line count", async () => {
  const ctx = createExecutionContext()
  const resp = await workerFetch(ctx, new Request(`${BASE_URL}/api/line-count`))
  expect(await resp.text()).not.toMatch(/^\{"lines"/)
})

test("PUT is not answered with a line count", async () => {
  const resp = await post("a\nb", "/api/line-count", { method: "PUT" })
  expect(await resp.text()).not.toMatch(/^\{"lines"/)
})

test("ignores the query string", async () => {
  const resp = await post("a\nb", "/api/line-count?x=1")
  expect(await resp.text()).toStrictEqual(JSON.stringify({ lines: 2 }))
})

test("stores and logs nothing", async () => {
  const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) => vi.spyOn(console, m))
  const before = (await env.R2.list()).objects.map((o) => o.key)
  const resp = await post("a\nb\n")
  expect(resp.status).toStrictEqual(200)
  const after = (await env.R2.list()).objects.map((o) => o.key)
  expect(after).toStrictEqual(before)
  for (const spy of spies) expect(spy).not.toHaveBeenCalled()
  vi.restoreAllMocks()
})
