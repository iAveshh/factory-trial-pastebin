# Plan: Shorten a long paste name in the middle (KAN-19)

Spec: `zforge-evidence/KAN-19/spec.md` (approved). Tier: medium. One task.

**Goal:** add the pure helper `shortenMiddle(text, max)` in `shared/`, with unit tests. No existing file changes, no new dependency, nothing uses the helper yet.

**Open question in the spec:** the approval leaves it open, so the plan follows the spec as written: length is counted in UTF-16 code units and surrogate pairs are not kept whole.

**Setup:** if `node_modules` is missing, run `npx --yes pnpm@10 install --frozen-lockfile`.

## Task 1: `shortenMiddle` and its tests

Covers acceptance criteria 1 to 5.

**Files**
- Create: `shared/test/shortenMiddle.spec.ts`
- Create: `shared/shortenMiddle.ts`

**Step 1: write the failing test** in `shared/test/shortenMiddle.spec.ts`:

```ts
import { describe, expect, test } from "vitest"
import { shortenMiddle } from "../shortenMiddle.js"

describe("shortenMiddle", () => {
  test("returns a text of at most max characters unchanged", () => {
    expect(shortenMiddle("", 3)).toStrictEqual("")
    expect(shortenMiddle("abc", 6)).toStrictEqual("abc")
    expect(shortenMiddle("abcdef", 6)).toStrictEqual("abcdef")
  })

  test("cuts a longer text in the middle to exactly max characters", () => {
    expect(shortenMiddle("abcdefgh", 7)).toStrictEqual("abc…fgh")
    expect(shortenMiddle("abcdefgh", 7)).toHaveLength(7)
    expect(shortenMiddle("abcd", 3)).toStrictEqual("a…d")
  })

  test("gives the start one more character than the end on an uneven split", () => {
    expect(shortenMiddle("abcdefgh", 6)).toStrictEqual("abc…gh")
  })

  test("throws a RangeError for a max below 3, even for a short text", () => {
    expect(() => shortenMiddle("abcdefgh", 2)).toThrow(RangeError)
    expect(() => shortenMiddle("a", 2)).toThrow(RangeError)
    expect(() => shortenMiddle("", 0)).toThrow(RangeError)
    expect(() => shortenMiddle("abc", -1)).toThrow(RangeError)
  })
})
```

**Step 2: run it and see it fail**

Run: `npm run test:factory`
Expected: fails, because `shared/test/shortenMiddle.spec.ts` cannot resolve `../shortenMiddle.js`. All other test files pass.

**Step 3: implement** `shared/shortenMiddle.ts`:

```ts
// Keeps the start and the end of a long text. Lengths are UTF-16 code units, so a cut can split a surrogate pair.
export function shortenMiddle(text: string, max: number): string {
  if (max < 3) {
    throw new RangeError(`max must be at least 3, got ${max}`)
  }
  if (text.length <= max) {
    return text
  }
  const kept = max - 1
  const start = text.slice(0, Math.ceil(kept / 2))
  const end = text.slice(text.length - Math.floor(kept / 2))
  return `${start}…${end}`
}
```

**Step 4: verify**

Run: `npm run test:factory`
Expected: passes, including the 4 tests of `shared/test/shortenMiddle.spec.ts` in the "Shared" project.

Run: `npm run check:factory`
Expected: passes (lint and type check).

**Step 5: commit**

`feat: add a shortenMiddle helper (KAN-19)`
