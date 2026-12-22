import { expect, test } from "vitest"
import { createExecutionContext } from "cloudflare:test"
import { BASE_URL, workerFetch } from "./testUtils.js"

const URL_PATH = `${BASE_URL}/api/byte-count`
const MAX_BYTES = 1048576

function post(body?: BodyInit) {
  return workerFetch(createExecutionContext(), new Request(URL_PATH, { method: "POST", body }))
}

async function expectCount(body: BodyInit | undefined, bytes: number) {
  const resp = await post(body)
  expect(resp.status).toStrictEqual(200)
  expect(resp.headers.get("Content-Type")).toStrictEqual("application/json")
  expect(resp.headers.get("Cache-Control")).toStrictEqual("no-store")
  expect(resp.headers.get("Access-Control-Allow-Origin")).toStrictEqual("*")
  expect(await resp.text()).toStrictEqual(JSON.stringify({ bytes }))
}

test("POST /api/byte-count counts an ASCII body", async () => {
  await expectCount("a b", 3)
})

test("POST /api/byte-count counts bytes, not characters", async () => {
  await expectCount("é", 2)
})

test("POST /api/byte-count counts an empty or missing body as 0", async () => {
  await expectCount("", 0)
  await expectCount(undefined, 0)
})

test("POST /api/byte-count accepts a body of exactly 1 MiB", async () => {
  await expectCount(new Uint8Array(MAX_BYTES), MAX_BYTES)
})

test("POST /api/byte-count refuses a body over 1 MiB with 413", async () => {
  const resp = await post(new Uint8Array(MAX_BYTES + 1))
  expect(resp.status).toStrictEqual(413)
  expect(resp.headers.get("Access-Control-Allow-Origin")).toStrictEqual("*")
})

test("POST /api/byte-count refuses an oversized stream without Content-Length", async () => {
  let sent = 0
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (sent > MAX_BYTES) {
        controller.close()
        return
      }
      const chunk = new Uint8Array(65536)
      sent += chunk.byteLength
      controller.enqueue(chunk)
    },
  })
  const request = new Request(URL_PATH, { method: "POST", body: stream })
  expect(request.headers.get("Content-Length")).toBeNull()
  const resp = await workerFetch(createExecutionContext(), request)
  expect(resp.status).toStrictEqual(413)
})

test("GET /api/byte-count does not return a byte count", async () => {
  const resp = await workerFetch(createExecutionContext(), new Request(URL_PATH))
  expect(resp.status).toStrictEqual(404)
  expect(await resp.text()).not.toContain('"bytes"')
})
