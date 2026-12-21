import { afterEach, describe, expect, it, vi } from "vitest"
import { addRole, BASE_URL, genRandomBlob, upload, workerFetch } from "./testUtils.js"
import { createExecutionContext, env, waitOnExecutionContext } from "cloudflare:test"
import { uploadMPU } from "../../shared/uploadPaste.js"
import type { PasteMetadata } from "../storage/storage.js"

const IP = "203.0.113.7"
const OTHER_IP = "198.51.100.9"

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

async function getMetadata(name: string) {
  const paste = await env.PB.getWithMetadata<PasteMetadata>("~" + name)
  return paste.metadata!
}

describe("uploader IP on create", () => {
  it("stores the address of the uploader", async () => {
    const ctx = createExecutionContext()
    await upload(ctx, { c: genRandomBlob(100), n: "ipcreate" }, { headers: { "CF-Connecting-IP": IP } })
    expect((await getMetadata("ipcreate")).uploaderIp).toStrictEqual(IP)
  })

  it("stores nothing without the header", async () => {
    const ctx = createExecutionContext()
    await upload(ctx, { c: genRandomBlob(100), n: "ipnone" })
    expect("uploaderIp" in (await getMetadata("ipnone"))).toStrictEqual(false)
  })

  it("stores nothing for a blank header and trims a padded one", async () => {
    const ctx = createExecutionContext()
    await upload(ctx, { c: genRandomBlob(100), n: "ipblank" }, { headers: { "CF-Connecting-IP": "   " } })
    expect("uploaderIp" in (await getMetadata("ipblank"))).toStrictEqual(false)
    await upload(ctx, { c: genRandomBlob(100), n: "ippad" }, { headers: { "CF-Connecting-IP": "  " + IP + " " } })
    expect((await getMetadata("ippad")).uploaderIp).toStrictEqual(IP)
  })

  it("stores 64 characters and skips 65", async () => {
    const ctx = createExecutionContext()
    const ok = "a".repeat(64)
    await upload(ctx, { c: genRandomBlob(100), n: "ip64" }, { headers: { "CF-Connecting-IP": ok } })
    expect((await getMetadata("ip64")).uploaderIp).toStrictEqual(ok)
    await upload(ctx, { c: genRandomBlob(100), n: "ip65" }, { headers: { "CF-Connecting-IP": "a".repeat(65) } })
    expect("uploaderIp" in (await getMetadata("ip65"))).toStrictEqual(false)
  })

  it("stores the address of a multipart upload", async () => {
    vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
      const req = new Request(input, init)
      req.headers.set("CF-Connecting-IP", IP)
      return await workerFetch(createExecutionContext(), req)
    })
    await uploadMPU(BASE_URL, 1024 * 1024 * 5, {
      isUpdate: false,
      content: new File([await genRandomBlob(1024 * 1024 * 6).arrayBuffer()], ""),
      name: "ipmpu",
    })
    expect((await getMetadata("ipmpu")).uploaderIp).toStrictEqual(IP)
  })
})

describe("uploader IP is kept", () => {
  it("through a PUT update", async () => {
    const ctx = createExecutionContext()
    const created = await upload(ctx, { c: genRandomBlob(100), n: "ipput" }, { headers: { "CF-Connecting-IP": IP } })
    await upload(
      ctx,
      { c: genRandomBlob(200) },
      { method: "PUT", url: created.manageUrl, headers: { "CF-Connecting-IP": OTHER_IP } },
    )
    expect((await getMetadata("ipput")).uploaderIp).toStrictEqual(IP)
  })

  it("through a multipart PUT update", async () => {
    const created = await upload(
      createExecutionContext(),
      { c: genRandomBlob(100), n: "ipmpuput" },
      { headers: { "CF-Connecting-IP": IP } },
    )
    vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
      const req = new Request(input, init)
      req.headers.set("CF-Connecting-IP", OTHER_IP)
      return await workerFetch(createExecutionContext(), req)
    })
    await uploadMPU(BASE_URL, 1024 * 1024 * 5, {
      isUpdate: true,
      content: new File([await genRandomBlob(1024 * 1024 * 6).arrayBuffer()], ""),
      manageUrl: created.manageUrl,
    })
    expect((await getMetadata("ipmpuput")).uploaderIp).toStrictEqual(IP)
  })

  it("through an access counter rewrite", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0)
    const ctx = createExecutionContext()
    const created = await upload(ctx, { c: genRandomBlob(100), n: "ipcount" }, { headers: { "CF-Connecting-IP": IP } })
    await workerFetch(ctx, created.url)
    await waitOnExecutionContext(ctx)
    const metadata = await getMetadata("ipcount")
    expect(metadata.accessCounter).toStrictEqual(1)
    expect(metadata.uploaderIp).toStrictEqual(IP)
  })
})

describe("uploader IP is never returned", () => {
  it("in any response", async () => {
    const ctx = createExecutionContext()
    const created = await upload(ctx, { c: genRandomBlob(100), n: "ipleak" }, { headers: { "CF-Connecting-IP": IP } })
    const updateReq = new Request(created.manageUrl, {
      method: "PUT",
      body: (() => {
        const fd = new FormData()
        fd.set("c", genRandomBlob(100), "")
        return fd
      })(),
      headers: { "CF-Connecting-IP": IP },
    })
    const responses = [
      new Response(JSON.stringify(created)),
      await workerFetch(ctx, created.url),
      await workerFetch(ctx, new Request(created.url, { method: "HEAD" })),
      await workerFetch(ctx, addRole(created.url, "m")),
      await workerFetch(ctx, new Request(created.url, { headers: { Accept: "text/html" } })),
      await workerFetch(ctx, addRole(created.url, "a")),
      await workerFetch(ctx, updateReq),
    ]
    for (const resp of responses) {
      for (const [k, v] of resp.headers) {
        expect(k).not.toContain(IP)
        expect(v).not.toContain(IP)
      }
      const body = await resp.text()
      expect(body).not.toContain(IP)
      expect(body).not.toContain("uploaderIp")
    }
  })
})
