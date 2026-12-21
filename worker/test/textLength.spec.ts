import { expect, test } from "vitest"
import { createExecutionContext } from "cloudflare:test"
import { BASE_URL, workerFetch } from "./testUtils.js"

async function post(body: string): Promise<Response> {
  const ctx = createExecutionContext()
  return await workerFetch(ctx, new Request(`${BASE_URL}/api/text-length`, { method: "POST", body }))
}

test("POST /api/text-length returns the length as no-store JSON", async () => {
  const resp = await post('{"text":"hello"}')
  expect(resp.status).toStrictEqual(200)
  expect(await resp.text()).toStrictEqual('{"length":5}')
  expect(resp.headers.get("Content-Type")).toStrictEqual("application/json")
  expect(resp.headers.get("Cache-Control")).toStrictEqual("no-store")
  expect(resp.headers.get("Access-Control-Allow-Origin")).toStrictEqual("*")
})

test("invalid JSON gives 400", async () => {
  const resp = await post("not json")
  expect(resp.status).toStrictEqual(400)
  expect(await resp.text()).toContain("text")
})

test.each(["{}", '{"text":5}', '{"text":null}', '{"text":["a"]}', "null", "[]"])(
  "body %s gives 400",
  async (body) => {
    const resp = await post(body)
    expect(resp.status).toStrictEqual(400)
    expect(await resp.text()).toContain("text")
  },
)

test("text over 10000 characters gives 413, exactly 10000 is accepted", async () => {
  const tooLong = await post(JSON.stringify({ text: "a".repeat(10001) }))
  expect(tooLong.status).toStrictEqual(413)
  const msg = await tooLong.text()
  expect(msg).toContain("text")
  expect(msg).toContain("10000")
  const ok = await post(JSON.stringify({ text: "a".repeat(10000) }))
  expect(ok.status).toStrictEqual(200)
  expect(await ok.text()).toStrictEqual('{"length":10000}')
})

test("empty text has length 0", async () => {
  const resp = await post('{"text":""}')
  expect(resp.status).toStrictEqual(200)
  expect(await resp.text()).toStrictEqual('{"length":0}')
})

test("extra fields are ignored", async () => {
  const resp = await post('{"text":"ab","x":1}')
  expect(await resp.text()).toStrictEqual('{"length":2}')
})

test("other routes are unchanged", async () => {
  const ctx = createExecutionContext()
  const ping = await workerFetch(ctx, new Request(`${BASE_URL}/ping`))
  expect(await ping.text()).toStrictEqual("pong")
  const health = await workerFetch(ctx, new Request(`${BASE_URL}/health`))
  expect(health.status).toStrictEqual(200)
  const version = await workerFetch(ctx, new Request(`${BASE_URL}/version`))
  expect(version.status).toStrictEqual(200)
  const limits = await workerFetch(ctx, new Request(`${BASE_URL}/limits`))
  expect(limits.status).toStrictEqual(200)
  expect(await limits.text()).toContain("maxExpirationSeconds")
  const other = await workerFetch(ctx, new Request(`${BASE_URL}/other-path`, { method: "POST", body: '{"text":"hello"}' }))
  expect(await other.text()).not.toContain('{"length"')
  const get = await workerFetch(ctx, new Request(`${BASE_URL}/api/text-length`))
  expect(await get.text()).not.toContain('{"length"')
})
