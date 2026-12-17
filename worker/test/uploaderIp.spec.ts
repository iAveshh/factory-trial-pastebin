import { afterEach, describe, expect, it, vi } from "vitest"
import { createExecutionContext, env, waitOnExecutionContext } from "cloudflare:test"
import { createPaste, getPaste, updatePaste } from "../storage/storage.js"
import type { PasteMetadata } from "../storage/storage.js"
import { MAX_UPLOADER_IP_LENGTH } from "../handlers/handleWrite.js"
import { upload } from "./testUtils.js"

afterEach(() => {
  vi.restoreAllMocks()
})

function writeOptions(extra: { uploaderIp?: string } = {}) {
  return {
    now: new Date(),
    contentLength: 3,
    expirationSeconds: 3600,
    passwd: "secret-password",
    isMPUComplete: false,
    ...extra,
  }
}

async function storedIp(name: string): Promise<string | undefined> {
  const item = await env.PB.getWithMetadata<PasteMetadata>(name)
  return item.metadata?.uploaderIp
}

describe("uploaderIp in storage", () => {
  it("createPaste stores the IP", async () => {
    const content = new TextEncoder().encode("abc").buffer
    await createPaste(env, "ip-create", content, writeOptions({ uploaderIp: "203.0.113.7" }))
    expect(await storedIp("ip-create")).toStrictEqual("203.0.113.7")
  })

  it("createPaste without IP stores none", async () => {
    await createPaste(env, "ip-none", new TextEncoder().encode("abc").buffer, writeOptions())
    expect(await storedIp("ip-none")).toBeUndefined()
  })

  it("updatePaste keeps the original IP and ignores the option", async () => {
    const original = await createPaste(
      env,
      "ip-update",
      new TextEncoder().encode("abc").buffer,
      writeOptions({ uploaderIp: "203.0.113.7" }),
    )
    await updatePaste(
      env,
      "ip-update",
      new TextEncoder().encode("def").buffer,
      original,
      writeOptions({ uploaderIp: "198.51.100.9" }),
    )
    expect(await storedIp("ip-update")).toStrictEqual("203.0.113.7")
  })

  it("updatePaste on a paste without IP stores none", async () => {
    const original = await createPaste(env, "ip-update-none", new TextEncoder().encode("abc").buffer, writeOptions())
    await updatePaste(
      env,
      "ip-update-none",
      new TextEncoder().encode("def").buffer,
      original,
      writeOptions({ uploaderIp: "198.51.100.9" }),
    )
    expect(await storedIp("ip-update-none")).toBeUndefined()
  })

  it("access counter rewrite keeps the IP", async () => {
    const content = new TextEncoder().encode("abc").buffer
    await createPaste(env, "ip-counter", content, writeOptions({ uploaderIp: "203.0.113.7" }))
    vi.spyOn(Math, "random").mockReturnValue(0)
    const ctx = createExecutionContext()
    await getPaste(env, "ip-counter", ctx)
    await waitOnExecutionContext(ctx)
    const item = await env.PB.getWithMetadata<PasteMetadata>("ip-counter")
    expect(item.metadata?.accessCounter).toStrictEqual(1)
    expect(item.metadata?.uploaderIp).toStrictEqual("203.0.113.7")
  })
})

describe("uploaderIp from CF-Connecting-IP", () => {
  const ctx = createExecutionContext()

  function nameOf(url: string): string {
    return url.slice(env.DEPLOY_URL.length + 1)
  }

  it("POST stores the header value", async () => {
    const resp = await upload(ctx, { c: "hello" }, { headers: { "CF-Connecting-IP": "203.0.113.7" } })
    expect(await storedIp(nameOf(resp.url))).toStrictEqual("203.0.113.7")
  })

  it("POST without header succeeds and stores none", async () => {
    const resp = await upload(ctx, { c: "hello" })
    expect(await storedIp(nameOf(resp.url))).toBeUndefined()
  })

  it("POST with empty header succeeds and stores none", async () => {
    const resp = await upload(ctx, { c: "hello" }, { headers: { "CF-Connecting-IP": "" } })
    expect(await storedIp(nameOf(resp.url))).toBeUndefined()
  })

  it("POST truncates an overlong header", async () => {
    const long = "1".repeat(100)
    const resp = await upload(ctx, { c: "hello" }, { headers: { "CF-Connecting-IP": long } })
    const stored = await storedIp(nameOf(resp.url))
    expect(stored).toStrictEqual(long.slice(0, MAX_UPLOADER_IP_LENGTH))
    expect(stored?.length).toStrictEqual(MAX_UPLOADER_IP_LENGTH)
  })

  it("PUT keeps the IP and responses do not leak it", async () => {
    const created = await upload(ctx, { c: "hello" }, { headers: { "CF-Connecting-IP": "203.0.113.7" } })
    expect(JSON.stringify(created)).not.toContain("203.0.113.7")
    expect(created).not.toHaveProperty("uploaderIp")

    const updated = await upload(
      ctx,
      { c: "world" },
      { method: "PUT", url: created.manageUrl, headers: { "CF-Connecting-IP": "198.51.100.9" } },
    )
    expect(JSON.stringify(updated)).not.toContain("203.0.113.7")
    expect(JSON.stringify(updated)).not.toContain("198.51.100.9")
    expect(updated).not.toHaveProperty("uploaderIp")
    expect(await storedIp(nameOf(created.url))).toStrictEqual("203.0.113.7")
  })
})
