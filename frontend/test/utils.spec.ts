import { describe, it, expect } from "vitest"
import { formatSize, verifyManageUrl } from "../utils/utils.js"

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

  it("keeps the KB, MB and GB outputs", () => {
    expect(formatSize(1024)).toBe("1.00 KB")
    expect(formatSize(1048576)).toBe("1.00 MB")
    expect(formatSize(1073741824)).toBe("1.00 GB")
  })

  it("keeps sizes under 1 TB in GB", () => {
    expect(formatSize(1073741824)).toBe("1.00 GB")
    expect(formatSize(1098974756864)).toBe("1023.50 GB")
  })

  it("formats sizes of 1 TB and more in TB", () => {
    expect(formatSize(1099511627776)).toBe("1.00 TB")
    expect(formatSize(1649267441664)).toBe("1.50 TB")
    expect(formatSize(2199023255552)).toBe("2.00 TB")
    expect(formatSize(1125899906842624)).toBe("1024.00 TB")
  })
})
