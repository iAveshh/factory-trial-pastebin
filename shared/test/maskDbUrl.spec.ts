import { describe, expect, it } from "vitest"
import { maskDbUrl } from "../maskDbUrl.js"

describe("maskDbUrl", () => {
  it("masks the password in the ticket example", () => {
    expect(maskDbUrl("postgres://u:secret@h:5432/db")).toBe("postgres://u:***@h:5432/db")
  })

  it("keeps path and query", () => {
    expect(maskDbUrl("postgres://u:secret@h:5432/db?sslmode=require")).toBe(
      "postgres://u:***@h:5432/db?sslmode=require",
    )
  })

  it("masks a URL with no path", () => {
    expect(maskDbUrl("postgres://u:secret@h:5432")).toBe("postgres://u:***@h:5432")
  })

  it.each([
    "postgres://u@h:5432/db",
    "postgres://h:5432/db",
    "postgres://u:@h:5432/db",
    "POSTGRES://U@H:5432/db/",
  ])("returns %s unchanged when there is no password", (url) => {
    expect(maskDbUrl(url)).toBe(url)
  })

  it.each(["p%40ss%3Aword", "a!b$c"])("masks the password %s", (password) => {
    const result = maskDbUrl(`postgres://u:${password}@h:5432/db`)
    expect(result).not.toContain(password)
    expect(new URL(result).password).toBe("***")
  })

  it("keeps user, host, port, path and query", () => {
    const input = "postgres://user:secret@host.example:6543/mydb?a=1&b=2"
    const before = new URL(input)
    const after = new URL(maskDbUrl(input))
    expect(after.username).toBe(before.username)
    expect(after.hostname).toBe(before.hostname)
    expect(after.port).toBe(before.port)
    expect(after.pathname).toBe(before.pathname)
    expect(after.search).toBe(before.search)
  })

  it.each(["", "not a url", "hunter2-secret-token", "postgres://u:p@h1:5432,h2:5432/db"])(
    "returns a placeholder for invalid input %j",
    (input) => {
      const result = maskDbUrl(input)
      expect(result).toBe("<invalid url>")
      if (input !== "") expect(result).not.toContain(input)
    },
  )
})
