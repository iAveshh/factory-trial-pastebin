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

  it("keeps the KB, MB and GB outputs", () => {
    expect(formatSize(1024)).toBe("1.00 KB")
    expect(formatSize(1048576)).toBe("1.00 MB")
    expect(formatSize(1073741824)).toBe("1.00 GB")
  })
})
