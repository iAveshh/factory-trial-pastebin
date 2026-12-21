import { connect } from "node:net"
import { describe, expect, it } from "vitest"
import { parseDbUrl, readDbConfigFromEnv } from "../dbConfig.js"

describe("readDbConfigFromEnv", () => {
  it("throws naming the variable when unset or empty", () => {
    expect(() => readDbConfigFromEnv({})).toThrow(/FACTORY_DB_URL/)
    expect(() => readDbConfigFromEnv({ FACTORY_DB_URL: "" })).toThrow(/FACTORY_DB_URL/)
  })

  it("returns the parsed config", () => {
    expect(readDbConfigFromEnv({ FACTORY_DB_URL: "postgres://u:p@h:5433/d" })).toEqual({
      host: "h",
      port: 5433,
      database: "d",
    })
  })
})

describe("test database", () => {
  it("answers an SSLRequest with N or S", { timeout: 15000 }, async () => {
    const { host, port } = readDbConfigFromEnv()
    console.log("FACTORY_DB_URL")
    const reply = await new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = []
      let settled = false
      let grace: ReturnType<typeof setTimeout> | undefined
      const socket = connect({ host, port })
      const finish = (err?: Error) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        if (grace) clearTimeout(grace)
        socket.destroy()
        if (err) reject(err)
        else resolve(Buffer.concat(chunks))
      }
      const timer = setTimeout(
        () => finish(new Error(`nothing answered from ${host}:${port} within 10 seconds`)),
        10000,
      )
      socket.on("connect", () => {
        const req = Buffer.alloc(8)
        req.writeUInt32BE(8, 0)
        req.writeUInt32BE(80877103, 4)
        socket.write(req)
      })
      socket.on("data", (d) => {
        chunks.push(Buffer.from(d))
        grace ??= setTimeout(() => finish(), 200)
      })
      socket.on("error", () => finish(new Error(`connection to ${host}:${port} failed`)))
      socket.on("close", () => {
        if (chunks.length === 0) finish(new Error(`${host}:${port} closed without answering`))
        else finish()
      })
    })
    expect(reply.length).toBe(1)
    expect(["N", "S"]).toContain(reply.toString("latin1"))
  })
})

describe("parseDbUrl", () => {
  it("parses a full URL", () => {
    expect(parseDbUrl("postgres://user:pass@host:5432/dbname")).toEqual({
      host: "host",
      port: 5432,
      database: "dbname",
    })
    expect(parseDbUrl("postgresql://user:pass@host:6543/dbname")).toEqual({
      host: "host",
      port: 6543,
      database: "dbname",
    })
  })

  it("defaults the port to 5432", () => {
    expect(parseDbUrl("postgres://u:p@host/dbname").port).toBe(5432)
  })

  it("decodes the database name", () => {
    expect(parseDbUrl("postgres://u:p@host/my%20db").database).toBe("my db")
  })

  it("strips IPv6 brackets", () => {
    expect(parseDbUrl("postgres://u:p@[::1]:5432/db").host).toBe("::1")
  })

  it("refuses bad input without echoing it", () => {
    const bad = [
      "not a url s3cretpw",
      "mysql://u:s3cretpw@host:3306/db",
      "postgres://u:s3cretpw@/db",
      "postgres:///db?x=s3cretpw",
      "postgres://u:s3cretpw@host:5432/",
    ]
    for (const input of bad) {
      let error: unknown
      try {
        parseDbUrl(input)
      } catch (e) {
        error = e
      }
      expect(error).toBeInstanceOf(Error)
      const message = (error as Error).message
      expect(message.length).toBeGreaterThan(0)
      expect(message).not.toContain("s3cretpw")
      expect(message).not.toContain(input)
    }
  })
})
