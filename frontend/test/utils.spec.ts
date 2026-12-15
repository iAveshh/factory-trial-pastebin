import { describe, it, expect } from "vitest"
import { formatSize } from "../utils/utils.js"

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

  it("trims trailing zeros in KB, MB and GB outputs", () => {
    expect(formatSize(1024)).toBe("1 KB")
    expect(formatSize(1048576)).toBe("1 MB")
    expect(formatSize(1073741824)).toBe("1 GB")
    expect(formatSize(1536)).toBe("1.5 KB")
    expect(formatSize(2 * 1024 * 1024)).toBe("2 MB")
    expect(formatSize(1.25 * 1024 ** 3)).toBe("1.25 GB")
    expect(formatSize(1100)).toBe("1.07 KB")
  })

  it("keeps sizes under 1 TB in GB", () => {
    expect(formatSize(1073741824)).toBe("1 GB")
    expect(formatSize(1098974756864)).toBe("1023.5 GB")
  })

  it("formats sizes of 1 TB and more in TB", () => {
    expect(formatSize(1099511627776)).toBe("1 TB")
    expect(formatSize(1649267441664)).toBe("1.5 TB")
    expect(formatSize(2199023255552)).toBe("2 TB")
    expect(formatSize(1125899906842624)).toBe("1024 TB")
  })
})
