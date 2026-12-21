import { expect, test } from "vitest"
import { createExecutionContext } from "cloudflare:test"
import { BASE_URL, workerFetch } from "./testUtils.js"

async function post(body: string): Promise<Response> {
  const ctx = createExecutionContext()
  return await workerFetch(
    ctx,
    new Request(`${BASE_URL}/api/truncate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    }),
  )
}

const send = (v: unknown) => post(JSON.stringify(v))

test("truncates text and answers JSON no-store", async () => {
  const resp = await send({ text: "hello world", max: 5 })
  expect(resp.status).toStrictEqual(200)
  expect(await resp.text()).toStrictEqual('{"text":"hello"}')
  expect(resp.headers.get("Content-Type")).toStrictEqual("application/json")
  expect(resp.headers.get("Cache-Control")).toStrictEqual("no-store")
})

test("rejects bodies that are not a JSON object", async () => {
  const bad = await post("not json")
  expect(bad.status).toStrictEqual(400)
  expect(await bad.text()).toContain("body must be JSON")
  for (const v of [[], null, "x"]) {
    expect((await send(v)).status).toStrictEqual(400)
  }
})

test("rejects a missing or non-string text", async () => {
  for (const v of [{ max: 1 }, { text: 5, max: 1 }]) {
    const resp = await send(v)
    expect(resp.status).toStrictEqual(400)
    expect(await resp.text()).toContain("text")
  }
})

test("rejects a missing or non-number max", async () => {
  for (const v of [{ text: "a" }, { text: "a", max: "5" }, { text: "a", max: null }]) {
    const resp = await send(v)
    expect(resp.status).toStrictEqual(400)
    expect(await resp.text()).toContain("max")
  }
})

test("limits text to 10000 characters", async () => {
  const tooLong = await send({ text: "a".repeat(10001), max: 5 })
  expect(tooLong.status).toStrictEqual(413)
  expect(await tooLong.text()).toContain("too long")
  const ok = await send({ text: "a".repeat(10000), max: 20000 })
  expect(ok.status).toStrictEqual(200)
})

test("returns short text unchanged", async () => {
  const resp = await send({ text: "hi", max: 10 })
  expect(await resp.text()).toStrictEqual('{"text":"hi"}')
})

test("handles negative, zero and fractional max", async () => {
  const neg = await send({ text: "hello", max: -1 })
  expect(neg.status).toStrictEqual(400)
  expect(await neg.text()).toContain("max")
  expect(await (await send({ text: "hello", max: 0 })).text()).toStrictEqual('{"text":""}')
  expect(await (await send({ text: "hello", max: 2.9 })).text()).toStrictEqual('{"text":"he"}')
})

test("counts code points, not UTF-16 units", async () => {
  expect(await (await send({ text: "a😀b", max: 2 })).text()).toStrictEqual('{"text":"a😀"}')
  expect(await (await send({ text: "😀😀", max: 1 })).text()).toStrictEqual('{"text":"😀"}')
})

test("validates max before length, and counts code points for the limit", async () => {
  expect((await send({ text: "a".repeat(10001), max: -1 })).status).toStrictEqual(400)
  expect((await send({ text: "😀".repeat(10001), max: 5 })).status).toStrictEqual(413)
})
