import { afterEach, describe, expect, it, vi } from "vitest"
import { createExecutionContext, env, waitOnExecutionContext } from "cloudflare:test"
import { createPaste, getPaste, updatePaste } from "../storage/storage.js"
import type { PasteMetadata } from "../storage/storage.js"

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
    await createPaste(env, "ip-create", new TextEncoder().encode("abc").buffer, writeOptions({ uploaderIp: "203.0.113.7" }))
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
    await createPaste(env, "ip-counter", new TextEncoder().encode("abc").buffer, writeOptions({ uploaderIp: "203.0.113.7" }))
    vi.spyOn(Math, "random").mockReturnValue(0)
    const ctx = createExecutionContext()
    await getPaste(env, "ip-counter", ctx)
    await waitOnExecutionContext(ctx)
    const item = await env.PB.getWithMetadata<PasteMetadata>("ip-counter")
    expect(item.metadata?.accessCounter).toStrictEqual(1)
    expect(item.metadata?.uploaderIp).toStrictEqual("203.0.113.7")
  })
})
