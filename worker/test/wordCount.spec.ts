import { describe, expect, test, vi } from "vitest"
import { createExecutionContext, env } from "cloudflare:test"
import { BASE_URL, workerFetch } from "./testUtils.js"

const URL_WORD_COUNT = `${BASE_URL}/api/word-count`

function streamOf(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder()
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk))
      controller.close()
    },
  })
}

async function post(body?: BodyInit) {
  const ctx = createExecutionContext()
  return await workerFetch(ctx, new Request(URL_WORD_COUNT, { method: "POST", body }))
}

async function expectWords(body: BodyInit | undefined, words: number) {
  const resp = await post(body)
  expect(resp.status).toStrictEqual(200)
  expect(await resp.text()).toStrictEqual(`{"words":${words}}`)
}

describe("POST /api/word-count", () => {
  test("counts words and answers no-store JSON with CORS", async () => {
    const resp = await post("a b")
    expect(resp.status).toStrictEqual(200)
    expect(await resp.text()).toStrictEqual('{"words":2}')
    expect(resp.headers.get("Content-Type")).toStrictEqual("application/json")
    expect(resp.headers.get("Cache-Control")).toStrictEqual("no-store")
    expect(resp.headers.get("Access-Control-Allow-Origin")).toStrictEqual("*")
  })

  test("ignores leading, repeated and trailing separators", async () => {
    await expectWords("  a\n\nb ", 2)
  })

  test("answers 0 for no body, an empty body and only separators", async () => {
    await expectWords(undefined, 0)
    await expectWords("", 0)
    await expectWords("  \t\r\n\r\n\t ", 0)
  })

  test("separates on tab and carriage return, not on a non-breaking space", async () => {
    await expectWords("a\tb\rc", 3)
    await expectWords("a\u00a0b", 1)
  })

  test("counts a word split across chunks once", async () => {
    await expectWords(streamOf(["he", "llo wor", "ld"]), 2)
  })

  test("stores and logs nothing", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) => vi.spyOn(console, m))
    const kvBefore = (await env.PB.list()).keys.length
    const r2Before = (await env.R2.list()).objects.length
    await expectWords("secret text", 2)
    expect((await env.PB.list()).keys.length).toStrictEqual(kvBefore)
    expect((await env.R2.list()).objects.length).toStrictEqual(r2Before)
    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled()
      spy.mockRestore()
    }
  })
})

test("GET /api/word-count answers 404 and no word count", async () => {
  const ctx = createExecutionContext()
  const resp = await workerFetch(ctx, new Request(URL_WORD_COUNT))
  expect(resp.status).toStrictEqual(404)
  expect(await resp.text()).not.toContain('"words"')
})

describe("POST /api/word-count size limit", () => {
  const MAX = 1048576
  const TOO_LARGE = `Error 413: text is too large (max ${MAX} bytes)\n`

  test("accepts exactly 1048576 bytes", async () => {
    await expectWords("a".repeat(MAX), 1)
    await expectWords(streamOf(["a".repeat(MAX - 1), "b"]), 1)
  })

  test("refuses 1048577 bytes", async () => {
    const resp = await post("a".repeat(MAX + 1))
    expect(resp.status).toStrictEqual(413)
    expect(await resp.text()).toStrictEqual(TOO_LARGE)
    expect(resp.headers.get("Access-Control-Allow-Origin")).toStrictEqual("*")
  })

  test("refuses a streamed body with no declared length", async () => {
    const ctx = createExecutionContext()
    const req = new Request(URL_WORD_COUNT, { method: "POST", body: streamOf(["a".repeat(MAX), "b"]) })
    expect(req.headers.get("Content-Length")).toBeNull()
    const resp = await workerFetch(ctx, req)
    expect(resp.status).toStrictEqual(413)
    expect(await resp.text()).toStrictEqual(TOO_LARGE)
  })

  test("stops reading once the limit is passed", async () => {
    const chunk = new Uint8Array(65536).fill(0x61)
    let pulled = 0
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (pulled === 64) return controller.close()
        pulled++
        controller.enqueue(chunk.slice())
      },
    })
    const resp = await post(body)
    expect(resp.status).toStrictEqual(413)
    expect(pulled).toBeLessThan(32)
  })
})
