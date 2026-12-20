import { describe, it, expect, beforeAll, beforeEach, afterEach, afterAll, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { DisplayPasteView } from "../pages/DisplayPasteView.js"

import "@testing-library/jest-dom/vitest"
import { stubBrowerFunctions, unStubBrowerFunctions } from "./testUtils.js"

beforeAll(() => {
  stubBrowerFunctions()
  globalThis.URL.createObjectURL = () => "blob:mock"
})

afterEach(() => {
  cleanup()
})

afterAll(() => {
  unStubBrowerFunctions()
})

function renderView(extra: Partial<Parameters<typeof DisplayPasteView>[0]> = {}) {
  return render(
    <DisplayPasteView
      isFileBinary={false}
      guessedEncoding={null}
      isDecrypted="not encrypted"
      forceShowBinary={false}
      setForceShowBinary={vi.fn()}
      isLoading={false}
      name="abcd"
      config={__WRANGLER_CONFIG__}
      pasteFile={new File(["hi"], "a.txt")}
      pasteContentBuffer={new TextEncoder().encode("hi")}
      {...extra}
    />,
  )
}

describe("DisplayPasteView expiry", () => {
  const NOW = new Date("2026-12-24T10:00:00.000Z")
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(NOW)
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it("shows 'in 1 day' for 24 hours ahead", () => {
    renderView({ expireAt: new Date(NOW.getTime() + 86_400_000).toISOString() })
    expect(screen.getByText("Expires: 2026-12-25 UTC (in 1 day)")).toBeInTheDocument()
  })

  it("shows 'today' for under 24 hours ahead", () => {
    renderView({ expireAt: new Date(NOW.getTime() + 5 * 3_600_000).toISOString() })
    expect(screen.getByText("Expires: 2026-12-24 UTC (today)")).toBeInTheDocument()
  })

  it("shows no suffix and does not throw when already expired", () => {
    expect(() => renderView({ expireAt: new Date(NOW.getTime() - 3_600_000).toISOString() })).not.toThrow()
    expect(screen.getByText("Expires: 2026-12-24 UTC")).toBeInTheDocument()
  })

  it("shows the expiry date in UTC without fixed colours or positioning", () => {
    renderView({ expireAt: "2026-12-27T10:00:00.000Z" })
    const el = screen.getByText("Expires: 2026-12-27 UTC (in 3 days)")
    expect(el).toBeInTheDocument()
    expect(el.className).not.toMatch(/\b(absolute|fixed)\b/)
    expect(el.className).not.toMatch(/\b(text|bg|border)-(red|green|blue|black|white|yellow|orange|purple|pink)/)
    expect(el.className).toContain("text-gray-500")
    expect(el.className).toContain("text-sm")
  })

  it("shows the expiry while loading with no paste file", () => {
    renderView({
      expireAt: "2026-12-27T10:00:00.000Z",
      isLoading: true,
      pasteFile: undefined,
      pasteContentBuffer: undefined,
    })
    expect(screen.getByText("Expires: 2026-12-27 UTC (in 3 days)")).toBeInTheDocument()
  })

  it("shows nothing without expireAt", () => {
    renderView()
    expect(screen.queryByText(/Expires/)).toBeNull()
  })

  it.each(["not a date", ""])("shows nothing and does not throw for %j", (expireAt) => {
    expect(() => renderView({ expireAt })).not.toThrow()
    expect(screen.queryByText(/Expires/)).toBeNull()
  })
})
