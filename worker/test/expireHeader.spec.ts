import { expect, test } from "vitest"
import { addRole, genRandomBlob, upload, workerFetch } from "./testUtils.js"
import { createExecutionContext } from "cloudflare:test"

async function setup() {
  const ctx = createExecutionContext()
  const json = await upload(ctx, { c: genRandomBlob(256) })
  const metaResp = await workerFetch(ctx, new Request(addRole(json.url, "m")))
  const meta = (await metaResp.json()) as { expireAt: string }
  return { ctx, json, meta }
}

test("GET returns X-Paste-Expires equal to expireAt", async () => {
  const { ctx, json, meta } = await setup()
  const resp = await workerFetch(ctx, new Request(json.url))
  expect(resp.status).toStrictEqual(200)
  const value = resp.headers.get("X-Paste-Expires")
  expect(value).not.toBeNull()
  expect(Number.isNaN(Date.parse(value as string))).toStrictEqual(false)
  expect(value).toStrictEqual(meta.expireAt)
})

test("HEAD returns the same X-Paste-Expires", async () => {
  const { ctx, json, meta } = await setup()
  const resp = await workerFetch(ctx, new Request(json.url, { method: "HEAD" }))
  expect(resp.status).toStrictEqual(200)
  expect(resp.headers.get("X-Paste-Expires")).toStrictEqual(meta.expireAt)
})

test("X-Paste-Expires is exposed to CORS", async () => {
  const { ctx, json } = await setup()
  const resp = await workerFetch(ctx, new Request(json.url))
  const expose = resp.headers.get("Access-Control-Expose-Headers") ?? ""
  expect(expose).toContain("X-Paste-Expires")
  expect(expose).toContain("Content-Disposition")
})

test("missing paste is 404 without X-Paste-Expires", async () => {
  const ctx = createExecutionContext()
  const resp = await workerFetch(ctx, new Request("https://localhost/notexist"))
  expect(resp.status).toStrictEqual(404)
  expect(resp.headers.has("X-Paste-Expires")).toStrictEqual(false)
})

test("existing headers unchanged", async () => {
  const ctx = createExecutionContext()
  const json = await upload(ctx, { c: genRandomBlob(256), lang: "js" })
  const resp = await workerFetch(ctx, new Request(json.url))
  expect(resp.headers.get("Content-Disposition")).toStrictEqual("inline")
  expect(resp.headers.get("X-PB-Highlight-Language")).toStrictEqual("js")
  expect(resp.headers.get("Access-Control-Expose-Headers")).toContain("X-PB-Highlight-Language")
  const resp2 = await workerFetch(ctx, new Request(json.url))
  expect(resp2.headers.get("ETag")).toStrictEqual(resp.headers.get("ETag"))
})

test("304 response has no X-Paste-Expires", async () => {
  const { ctx, json } = await setup()
  const future = new Date(Date.now() + 86400_000).toUTCString()
  const resp = await workerFetch(ctx, new Request(json.url, { headers: { "If-Modified-Since": future } }))
  expect(resp.status).toStrictEqual(304)
  expect(resp.headers.has("X-Paste-Expires")).toStrictEqual(false)
})
