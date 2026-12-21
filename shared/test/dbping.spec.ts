import * as net from "node:net"
import { afterEach, describe, expect, it } from "vitest"

const SSL_REQUEST = Buffer.from([0x00, 0x00, 0x00, 0x08, 0x04, 0xd2, 0x16, 0x2f])
const TIMEOUT_MESSAGE = "no answer from the test database within 10 seconds"

function readDbConfig(env: Record<string, string | undefined>): { host: string; port: number } {
  const host = env.FACTORY_DB_HOST
  if (!host) throw new Error("FACTORY_DB_HOST is not set")
  const rawPort = env.FACTORY_DB_PORT
  if (!rawPort || !/^\d+$/.test(rawPort)) throw new Error("FACTORY_DB_PORT is not a valid port")
  const port = Number(rawPort)
  if (port < 1 || port > 65535) throw new Error("FACTORY_DB_PORT is not a valid port")
  return { host, port }
}

function pingDb(host: string, port: number, timeoutMs = 10000): Promise<void> {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host, port })
    let settled = false
    const settle = (err?: Error) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      socket.destroy()
      if (err) reject(err)
      else resolve()
    }
    const timer = setTimeout(() => settle(new Error(TIMEOUT_MESSAGE)), timeoutMs)
    socket.on("connect", () => {
      const req = Buffer.alloc(8)
      req.writeUInt32BE(8, 0)
      req.writeUInt32BE(80877103, 4)
      socket.write(req)
    })
    socket.on("data", (data) => {
      if (data.length === 1 && (data[0] === 0x4e || data[0] === 0x53)) settle()
      else {
        const first = data.length > 0 ? data[0].toString(16).padStart(2, "0") : "none"
        settle(new Error(`unexpected answer from the test database: length ${data.length}, first byte 0x${first}`))
      }
    })
    socket.on("error", (err: NodeJS.ErrnoException) => {
      settle(new Error(`cannot reach the test database (${err.code ?? "unknown"})`))
    })
  })
}

const servers: net.Server[] = []
const noop = (): void => undefined

async function startStub(onConnection: (socket: net.Socket) => void): Promise<number> {
  const server = net.createServer(onConnection)
  servers.push(server)
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r))
  return (server.address() as net.AddressInfo).port
}

afterEach(async () => {
  await Promise.all(servers.splice(0).map((s) => new Promise<void>((r) => s.close(() => r()))))
})

describe("readDbConfig", () => {
  it("names a missing or empty host", () => {
    expect(() => readDbConfig({ FACTORY_DB_PORT: "5432" })).toThrow("FACTORY_DB_HOST")
    expect(() => readDbConfig({ FACTORY_DB_HOST: "", FACTORY_DB_PORT: "5432" })).toThrow("FACTORY_DB_HOST")
  })

  it("names a missing, empty or invalid port without leaking values", () => {
    const host = "secret-host.invalid"
    for (const port of [undefined, "", "abc", "0", "65536", "54.3"]) {
      let message = ""
      try {
        readDbConfig({ FACTORY_DB_HOST: host, FACTORY_DB_PORT: port })
      } catch (e) {
        message = (e as Error).message
      }
      expect(message).toContain("FACTORY_DB_PORT")
      expect(message).not.toContain(host)
      if (port) expect(message).not.toContain(port)
    }
  })

  it("returns a numeric port", () => {
    expect(readDbConfig({ FACTORY_DB_HOST: "h", FACTORY_DB_PORT: "5432" })).toEqual({ host: "h", port: 5432 })
  })
})

describe("pingDb", () => {
  it("sends the 8-byte SSLRequest and accepts N", async () => {
    let received = Buffer.alloc(0)
    const port = await startStub((s) => {
      s.on("data", (d: Buffer) => {
        received = Buffer.concat([received, d])
        s.write("N")
      })
      s.on("error", noop)
    })
    await pingDb("127.0.0.1", port)
    expect(received.equals(SSL_REQUEST)).toBe(true)
  })

  it("accepts S", async () => {
    const port = await startStub((s) => {
      s.on("data", () => s.write("S"))
      s.on("error", noop)
    })
    await expect(pingDb("127.0.0.1", port)).resolves.toBeUndefined()
  })

  it("rejects any other single byte", async () => {
    const port = await startStub((s) => {
      s.on("data", () => s.write("X"))
      s.on("error", noop)
    })
    const err = await pingDb("127.0.0.1", port).then(
      () => null,
      (e: Error) => e,
    )
    expect(err?.message).toContain("length 1")
    expect(err?.message).toContain("0x58")
    expect(err?.message).not.toContain("127.0.0.1")
    expect(err?.message).not.toContain(String(port))
  })

  it("rejects a two-byte answer", async () => {
    const port = await startStub((s) => {
      s.on("data", () => s.write("NN"))
      s.on("error", noop)
    })
    await expect(pingDb("127.0.0.1", port)).rejects.toThrow("length 2")
  })

  it("times out when nothing answers and destroys the socket", async () => {
    let closed: Promise<void> = Promise.resolve()
    const port = await startStub((s) => {
      closed = new Promise<void>((r) => s.on("close", () => r()))
      s.resume()
      s.on("error", noop)
    })
    await expect(pingDb("127.0.0.1", port, 200)).rejects.toThrow(TIMEOUT_MESSAGE)
    await closed
  })

  it("maps a refused connection to its code without host or port", async () => {
    const port = await startStub(noop)
    await new Promise<void>((r) => servers.pop()!.close(() => r()))
    const err = await pingDb("127.0.0.1", port).then(
      () => null,
      (e: Error) => e,
    )
    expect(err?.message).toContain("ECONNREFUSED")
    expect(err?.message).not.toContain("127.0.0.1")
    expect(err?.message).not.toContain(String(port))
  })

  it("maps an unresolvable host without leaking its name", async () => {
    const err = await pingDb("nonexistent.invalid", 5432).then(
      () => null,
      (e: Error) => e,
    )
    expect(err?.message).toMatch(/cannot reach the test database \(\w+\)/)
    expect(err?.message).not.toContain("nonexistent.invalid")
  })
})

describe("test database", () => {
  it("the test database answers an SSLRequest", async (ctx) => {
    if (!process.env.FACTORY_DB_HOST && process.env.CI === "true") {
      console.log("dbping: skipped, the database is not provided in this CI")
      ctx.skip()
    }
    const { host, port } = readDbConfig(process.env)
    console.log("dbping: read FACTORY_DB_HOST, FACTORY_DB_PORT")
    await pingDb(host, port)
  }, 15000)
})
