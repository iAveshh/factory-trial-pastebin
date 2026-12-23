import { expect, test } from "vitest"
import { createExecutionContext } from "cloudflare:test"
import { BASE_URL, workerFetch } from "./testUtils.js"

const CHECKSUM_URL = `${BASE_URL}/api/checksum`
const MAX_BYTES = 1048576
const ABC_SHA256 = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
const EMPTY_SHA256 = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"

async function sha256Hex(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  return Buffer.from(await crypto.subtle.digest("SHA-256", bytes)).toString("hex")
}

async function postChecksum(body?: BodyInit): Promise<Response> {
  return await workerFetch(createExecutionContext(), new Request(CHECKSUM_URL, { method: "POST", body }))
}

test("POST /api/checksum answers 200 with the SHA-256 of the body as no-store JSON", async () => {
  const resp = await postChecksum("abc")
  expect(resp.status).toStrictEqual(200)
  expect(await resp.text()).toStrictEqual(`{"sha256":"${ABC_SHA256}"}`)
  expect(resp.headers.get("Content-Type")).toStrictEqual("application/json")
  expect(resp.headers.get("Cache-Control")).toStrictEqual("no-store")
  expect(resp.headers.get("Access-Control-Allow-Origin")).toStrictEqual("*")
})

test("POST /api/checksum hashes zero bytes for an empty or absent body", async () => {
  for (const body of ["", undefined]) {
    const resp = await postChecksum(body)
    expect(resp.status).toStrictEqual(200)
    expect(await resp.json()).toStrictEqual({ sha256: EMPTY_SHA256 })
  }
})

test("POST /api/checksum hashes bytes that are not valid UTF-8 as they are", async () => {
  const bytes = new Uint8Array([0xff, 0xfe, 0x00, 0x80, 0xc3, 0x28])
  const resp = await postChecksum(bytes)
  expect(resp.status).toStrictEqual(200)
  expect(await resp.json()).toStrictEqual({ sha256: await sha256Hex(bytes) })
})

test("POST /api/checksum accepts a body of exactly 1048576 bytes", async () => {
  // a varying pattern, so chunks joined in the wrong order change the hash
  const bytes = Uint8Array.from({ length: MAX_BYTES }, (_, i) => i % 251)
  const resp = await postChecksum(bytes)
  expect(resp.status).toStrictEqual(200)
  expect(await resp.json()).toStrictEqual({ sha256: await sha256Hex(bytes) })
})

test("POST /api/checksum refuses a body of 1048577 bytes with 413", async () => {
  const resp = await postChecksum(new Uint8Array(MAX_BYTES + 1))
  expect(resp.status).toStrictEqual(413)
  expect(await resp.text()).toMatch(/^Error 413: /)
  expect(resp.headers.get("Access-Control-Allow-Origin")).toStrictEqual("*")
})

test("POST /api/checksum stops reading a streamed body without Content-Length at the limit", async () => {
  const chunkBytes = 65536
  const totalChunks = 64 // 4 MiB, four times the limit
  let pulled = 0
  const stream = new ReadableStream<Uint8Array<ArrayBuffer>>({
    pull(controller) {
      if (pulled === totalChunks) {
        controller.close()
        return
      }
      pulled++
      controller.enqueue(new Uint8Array(chunkBytes))
    },
  })
  const request = new Request(CHECKSUM_URL, { method: "POST", body: stream })
  expect(request.headers.get("Content-Length")).toBeNull()
  const resp = await workerFetch(createExecutionContext(), request)
  expect(resp.status).toStrictEqual(413)
  expect(pulled).toBeLessThan(totalChunks)
})

test("GET /api/checksum answers 404 without a checksum", async () => {
  const resp = await workerFetch(createExecutionContext(), new Request(CHECKSUM_URL))
  expect(resp.status).toStrictEqual(404)
  expect(await resp.text()).not.toContain("sha256")
})

test("only the exact /api/checksum pathname is special-cased", async () => {
  const resp = await workerFetch(
    createExecutionContext(),
    new Request(`${CHECKSUM_URL}/`, { method: "POST", body: "abc" }),
  )
  // the generic upload branch refuses a body that is not multipart/form-data
  expect(resp.status).toStrictEqual(400)
})
