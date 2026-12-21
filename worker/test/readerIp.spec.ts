import { expect, it, beforeEach, vi, afterEach } from "vitest"
import { addRole, genRandomBlob, upload, workerFetch } from "./testUtils.js"
import { createExecutionContext, env, waitOnExecutionContext } from "cloudflare:test"
import type { PasteMetadata } from "../storage/storage.js"

const IP = "203.0.113.7"

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.5)
})

afterEach(() => {
  vi.restoreAllMocks()
})

async function getStored(name: string) {
  return await env.PB.getWithMetadata<PasteMetadata>("~" + name)
}

// write the paste back with extra metadata fields
async function seed(name: string, extra: Record<string, unknown>) {
  const item = await env.PB.getWithMetadata<PasteMetadata>("~" + name, { type: "arrayBuffer" })
  const metadata = { ...item.metadata!, ...extra } as PasteMetadata
  await env.PB.put("~" + name, item.value!, { metadata, expiration: metadata.willExpireAtUnix + 100 })
  return metadata
}

async function uploadPaste(name: string) {
  const ctx = createExecutionContext()
  const resp = await upload(ctx, { c: genRandomBlob(100), n: name })
  return { ctx, resp }
}

function readWithIp(url: string, ip?: string) {
  return new Request(url, ip === undefined ? {} : { headers: { "CF-Connecting-IP": ip } })
}

it("lastReaderIp survives an update", async () => {
  const { ctx, resp } = await uploadPaste("upd")
  await seed("upd", { lastReaderIp: IP })
  await upload(ctx, { c: genRandomBlob(50) }, { method: "PUT", url: resp.manageUrl })
  expect((await getStored("upd")).metadata?.lastReaderIp).toStrictEqual(IP)
})

it("lastReaderIp survives the counter write", async () => {
  vi.spyOn(Math, "random").mockReturnValue(0)
  const { ctx, resp } = await uploadPaste("cnt")
  await seed("cnt", { lastReaderIp: IP })
  await workerFetch(ctx, resp.url)
  await waitOnExecutionContext(ctx)
  const metadata = (await getStored("cnt")).metadata
  expect(metadata?.accessCounter).toStrictEqual(1)
  expect(metadata?.lastReaderIp).toStrictEqual(IP)
})

it("meta response has no IP", async () => {
  const { ctx, resp } = await uploadPaste("met")
  await seed("met", { lastReaderIp: IP })
  const r = await workerFetch(ctx, addRole(resp.url, "m"))
  expect(await r.text()).not.toContain(IP)
  expect([...r.headers.values()].join("\n")).not.toContain(IP)
})

it("records the reader IP and replaces it on the next read", async () => {
  const { ctx, resp } = await uploadPaste("rec")
  expect(Object.keys((await getStored("rec")).metadata!)).not.toContain("lastReaderIp")
  await workerFetch(ctx, readWithIp(resp.url, IP))
  await waitOnExecutionContext(ctx)
  expect((await getStored("rec")).metadata?.lastReaderIp).toStrictEqual(IP)
  await workerFetch(ctx, readWithIp(resp.url, "198.51.100.9"))
  await waitOnExecutionContext(ctx)
  expect((await getStored("rec")).metadata?.lastReaderIp).toStrictEqual("198.51.100.9")
})

it("a read without a usable header keeps the stored IP", async () => {
  const { ctx, resp } = await uploadPaste("nohdr")
  await seed("nohdr", { lastReaderIp: IP })
  for (const ip of [undefined, "   "]) {
    const r = await workerFetch(ctx, readWithIp(resp.url, ip))
    expect(r.status).toStrictEqual(200)
    await waitOnExecutionContext(ctx)
    expect((await getStored("nohdr")).metadata?.lastReaderIp).toStrictEqual(IP)
  }
  const fresh = await uploadPaste("fresh")
  await workerFetch(fresh.ctx, readWithIp(fresh.resp.url))
  await waitOnExecutionContext(fresh.ctx)
  expect(Object.keys((await getStored("fresh")).metadata!)).not.toContain("lastReaderIp")
})

it("a missing paste stores nothing", async () => {
  const ctx = createExecutionContext()
  const r = await workerFetch(ctx, readWithIp(env.DEPLOY_URL + "/nonexist", IP))
  await waitOnExecutionContext(ctx)
  expect(r.status).toStrictEqual(404)
  expect(await env.PB.get("~nonexist")).toBeNull()
})

it("an expired paste is deleted and stores no IP", async () => {
  const { ctx, resp } = await uploadPaste("exp")
  const now = Math.floor(Date.now() / 1000)
  await seed("exp", { willExpireAtUnix: now - 10 })
  const kvItem = await env.PB.getWithMetadata("~exp", { type: "arrayBuffer" })
  await env.PB.put("~exp", kvItem.value!, { metadata: kvItem.metadata, expiration: now + 3600 })
  const r = await workerFetch(ctx, readWithIp(resp.url, IP))
  await waitOnExecutionContext(ctx)
  expect(r.status).toStrictEqual(404)
  expect(await env.PB.get("~exp")).toBeNull()
})

it("the IP is not in any response", async () => {
  const { ctx, resp } = await uploadPaste("leak")
  const put = await workerFetch(
    ctx,
    new Request(resp.manageUrl, { method: "PUT", body: "x", headers: { "CF-Connecting-IP": IP } }),
  )
  const all: Response[] = [put]
  for (const role of ["", "a", "m"]) {
    all.push(await workerFetch(ctx, readWithIp(role ? addRole(resp.url, role) : resp.url, IP)))
  }
  all.push(
    await workerFetch(
      ctx,
      new Request(addRole(resp.url, "u"), { method: "HEAD", headers: { "CF-Connecting-IP": IP } }),
    ),
  )
  for (const r of all) {
    expect([...r.headers.values()].join("\n")).not.toContain(IP)
    expect(await r.text()).not.toContain(IP)
  }
  await waitOnExecutionContext(ctx)
})

it("an R2 miss returns 404 and stores nothing", async () => {
  vi.spyOn(Math, "random").mockReturnValue(0)
  const ctx = createExecutionContext()
  const now = Math.floor(Date.now() / 1000)
  const metadata = {
    schemaVersion: 1,
    location: "R2",
    passwd: "p",
    lastModifiedAtUnix: now,
    createdAtUnix: now,
    willExpireAtUnix: now + 3600,
    accessCounter: 0,
    sizeBytes: 10,
  }
  await env.PB.put("~r2miss", "", { metadata, expiration: now + 3600 })
  const r = await workerFetch(ctx, readWithIp(env.DEPLOY_URL + "/r2miss", IP))
  await waitOnExecutionContext(ctx)
  expect(r.status).toStrictEqual(404)
  const stored = await getStored("r2miss")
  expect(stored.metadata?.lastReaderIp).toBeUndefined()
  expect(stored.metadata?.accessCounter).toStrictEqual(0)
})

// hold the re-read of the write-back until the returned function is called
function gateRecheck() {
  let open!: () => void
  const gate = new Promise<void>((resolve) => (open = resolve))
  const original = env.PB.getWithMetadata.bind(env.PB) as (...args: unknown[]) => Promise<unknown>
  vi.spyOn(env.PB, "getWithMetadata").mockImplementation((async (...args: unknown[]) => {
    if ((args[1] as { type?: string } | undefined)?.type === "stream") await gate
    return original(...args)
  }) as never)
  return open
}

it("no write-back after the paste was changed meanwhile", async () => {
  const { ctx, resp } = await uploadPaste("race")
  const release = gateRecheck()
  await workerFetch(ctx, readWithIp(resp.url, IP))
  const old = (await getStored("race")).metadata!
  await env.PB.put("~race", "changed", {
    metadata: { ...old, lastModifiedAtUnix: old.lastModifiedAtUnix + 1 },
    expiration: old.willExpireAtUnix + 100,
  })
  release()
  await waitOnExecutionContext(ctx)
  const after = await env.PB.getWithMetadata<PasteMetadata>("~race")
  expect(after.value).toStrictEqual("changed")
  expect(after.metadata?.lastReaderIp).toBeUndefined()
})

it("no write-back after the paste was deleted meanwhile", async () => {
  const { ctx, resp } = await uploadPaste("gone")
  const release = gateRecheck()
  await workerFetch(ctx, readWithIp(resp.url, IP))
  await env.PB.delete("~gone")
  release()
  await waitOnExecutionContext(ctx)
  expect(await env.PB.get("~gone")).toBeNull()
})
