import { expect, test } from "vitest"
import { createExecutionContext } from "cloudflare:test"
import { BASE_URL, workerFetch } from "./testUtils.js"

async function post(body: string): Promise<Response> {
  const ctx = createExecutionContext()
  return await workerFetch(ctx, new Request(`${BASE_URL}/api/word-count`, { method: "POST", body }))
}

test("counts words and answers JSON with no-store headers", async () => {
  const resp = await post(JSON.stringify({ text: "hello big world" }))
  expect(resp.status).toStrictEqual(200)
  expect(await resp.json()).toStrictEqual({ words: 3 })
  expect(resp.headers.get("Content-Type")).toStrictEqual("application/json")
  expect(resp.headers.get("Cache-Control")).toStrictEqual("no-store")
})

test("mixed whitespace is a single separator and edges are ignored", async () => {
  const resp = await post(JSON.stringify({ text: "  a\t\tb\n\n c  " }))
  expect(resp.status).toStrictEqual(200)
  expect(await resp.json()).toStrictEqual({ words: 3 })
})

test("empty and whitespace-only text count zero", async () => {
  for (const text of ["", "  \n\t "]) {
    const resp = await post(JSON.stringify({ text }))
    expect(resp.status).toStrictEqual(200)
    expect(await resp.json()).toStrictEqual({ words: 0 })
  }
})

test("invalid JSON gives 400", async () => {
  const resp = await post("not json")
  expect(resp.status).toStrictEqual(400)
  expect(await resp.text()).toContain('"text"')
})

test("bodies without a string text give 400", async () => {
  const bodies = ["null", "[]", "{}", '{"text":5}', '{"text":null}', '{"text":[]}', '{"text":{}}']
  for (const body of bodies) {
    const resp = await post(body)
    expect(resp.status, body).toStrictEqual(400)
    expect(await resp.text(), body).toContain('"text"')
  }
})

test("text over 10000 UTF-16 units gives 413", async () => {
  const ok = await post(JSON.stringify({ text: "a".repeat(10000) }))
  expect(ok.status).toStrictEqual(200)
  expect(await ok.json()).toStrictEqual({ words: 1 })
  const tooLong = await post(JSON.stringify({ text: "a".repeat(10001) }))
  expect(tooLong.status).toStrictEqual(413)
  expect(await tooLong.text()).toContain("too long")
  const emoji = await post(JSON.stringify({ text: "😀".repeat(5001) }))
  expect(emoji.status).toStrictEqual(413)
})

test("other routes are unchanged", async () => {
  const ctx = createExecutionContext()
  const ping = await workerFetch(ctx, new Request(`${BASE_URL}/ping`))
  expect(await ping.text()).toStrictEqual("pong")
  const health = await workerFetch(ctx, new Request(`${BASE_URL}/health`))
  expect(health.status).toStrictEqual(200)
})
