import { describe, it, expect } from "vitest"
import { formatDaysLeft, formatSize, verifyManageUrl } from "../utils/utils.js"

describe("formatDaysLeft", () => {
  const now = new Date("2026-12-24T10:00:00.000Z")
  const DAY = 86_400_000
  const at = (ms: number) => new Date(now.getTime() + ms)

  it("returns 'in 3 days' for 3 days ahead", () => {
    expect(formatDaysLeft(at(3 * DAY), now)).toBe("in 3 days")
  })
  it("returns 'in 1 day' for exactly 24h", () => {
    expect(formatDaysLeft(at(DAY), now)).toBe("in 1 day")
  })
  it("floors partial days", () => {
    expect(formatDaysLeft(at(2.5 * DAY), now)).toBe("in 2 days")
  })
  it("returns 'today' under 24h", () => {
    expect(formatDaysLeft(at(DAY - 1), now)).toBe("today")
    expect(formatDaysLeft(at(0), now)).toBe("today")
  })
  it("returns null when already expired", () => {
    expect(formatDaysLeft(at(-1), now)).toBeNull()
  })
})

describe("verifyManageUrl", () => {
  const config = { DEPLOY_URL: "https://pb.example.com" } as Env

  it("reports a foreign origin with correct grammar", () => {
    expect(verifyManageUrl("https://evil.example.org/abc:secret", config)).toEqual([
      false,
      "URL should start with https://pb.example.com",
    ])
  })

  it("reports a missing colon", () => {
    expect(verifyManageUrl("https://pb.example.com/abc", config)).toEqual([
      false,
      "URL should contain a colon after the paste name",
    ])
  })

  it("rejects text that is not a URL", () => {
    expect(verifyManageUrl("not a url", config)).toEqual([false, "Invalid manage URL"])
  })

  it("accepts a valid manage URL", () => {
    expect(verifyManageUrl("https://pb.example.com/abc:secret", config)).toEqual([true, ""])
  })
})

describe("formatSize", () => {
  it("formats zero as 0 Bytes", () => {
    expect(formatSize(0)).toBe("0 Bytes")
  })

  it("formats one byte as 1 Byte", () => {
    expect(formatSize(1)).toBe("1 Byte")
  })

  it("keeps the plural Bytes label for 2 and 1023", () => {
    expect(formatSize(2)).toBe("2 Bytes")
    expect(formatSize(1023)).toBe("1023 Bytes")
  })

  it("formats 500 as 500 Bytes", () => {
    expect(formatSize(500)).toBe("500 Bytes")
  })

  it("uses one decimal in KB and trims trailing zeros in MB and GB", () => {
    expect(formatSize(1024)).toBe("1.0 KB")
    expect(formatSize(1048576)).toBe("1 MB")
    expect(formatSize(1073741824)).toBe("1 GB")
    expect(formatSize(1536)).toBe("1.5 KB")
    expect(formatSize(2 * 1024 * 1024)).toBe("2 MB")
    expect(formatSize(1.25 * 1024 ** 3)).toBe("1.25 GB")
    expect(formatSize(1100)).toBe("1.1 KB")
  })

  it("formats 2048 as 2.0 KB and 1023 as Bytes", () => {
    expect(formatSize(2048)).toBe("2.0 KB")
    expect(formatSize(1023)).toBe("1023 Bytes")
  })

  it("leaves 1 MiB and above unchanged", () => {
    expect(formatSize(1048576)).toBe("1 MB")
    expect(formatSize(1572864)).toBe("1.5 MB")
  })

  it("switches to MB when the KB value would round to 1024.0", () => {
    expect(formatSize(1048575)).toBe("1 MB")
    expect(formatSize(1048524)).toBe("1023.9 KB")
  })

  it("keeps sizes under 1 TB in GB", () => {
    expect(formatSize(1073741824)).toBe("1 GB")
    expect(formatSize(1098974756864)).toBe("1023.5 GB")
  })

  it("formats sizes of 1 TB and more in TB", () => {
    expect(formatSize(1099511627776)).toBe("1 TB")
    expect(formatSize(1649267441664)).toBe("1.5 TB")
    expect(formatSize(2199023255552)).toBe("2 TB")
    expect(formatSize(1024 ** 5 - 1)).toBe("1024 TB")
  })

  it("formats sizes of 1 PB and more in PB", () => {
    expect(formatSize(1024 ** 5)).toBe("1 PB")
    expect(formatSize(1.5 * 1024 ** 5)).toBe("1.5 PB")
    expect(formatSize(1125899906842624)).toBe("1 PB")
  })
})
