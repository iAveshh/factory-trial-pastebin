# formatDuration (issue-124, KAN-18) implementation plan

**Goal:** add `formatDuration(ms: number): string` in `shared/` for readable log durations.

**Architecture:** one pure function in a new file with no imports and no callers. The existing `Shared` vitest project (`vitest.config.js`, `include: ["shared/test/**/*.spec.ts"]`) picks up the test with no configuration change.

**Constraints:** no new dependency; no change in `worker/` or `frontend/`; all values truncate, never round up.

**Commands:** install `npx --yes pnpm@10 install --frozen-lockfile`, test `npm run test:factory`, check `npm run check:factory`.

## Task 1: formatDuration

**Files:**

- Create: `shared/test/formatDuration.spec.ts`
- Create: `shared/formatDuration.ts`

**Produces:** `export function formatDuration(ms: number): string`

- [ ] **Step 1: install dependencies**

Run `npx --yes pnpm@10 install --frozen-lockfile`. Expected: exits 0.

- [ ] **Step 2: write the failing test** in `shared/test/formatDuration.spec.ts`

```ts
import { describe, expect, it } from "vitest"
import { formatDuration } from "../formatDuration.js"

describe("formatDuration", () => {
  it.each([
    [0, "0ms"],
    [250, "250ms"],
    [999, "999ms"],
    [999.9, "999ms"],
    [1000, "1s"],
    [1500, "1.5s"],
    [2000, "2s"],
    [1999, "1.9s"],
    [59999, "59.9s"],
    [60000, "1m 0s"],
    [119999, "1m 59s"],
    [125000, "2m 5s"],
    [3600000, "60m 0s"],
  ])("formats %s as %s", (ms, expected) => {
    expect(formatDuration(ms)).toBe(expected)
  })

  it.each([-1, NaN, Infinity, -Infinity])("throws a RangeError for %s", (ms) => {
    expect(() => formatDuration(ms)).toThrow(RangeError)
  })
})
```

- [ ] **Step 3: run the test and see it fail**

Run `npm run test:factory`. Expected: `shared/test/formatDuration.spec.ts` fails because `../formatDuration.js` cannot be resolved; no other new failure.

- [ ] **Step 4: implement** `shared/formatDuration.ts`

```ts
export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) throw new RangeError(`invalid duration: ${ms}`)
  if (ms < 1000) return `${Math.floor(ms)}ms`
  if (ms < 60000) return `${Math.floor(ms / 100) / 10}s`
  return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`
}
```

- [ ] **Step 5: verify**

Run `npm run test:factory`. Expected: passes, including the 17 `formatDuration` cases.

Run `npm run check:factory`. Expected: passes.

- [ ] **Step 6: commit**

```
git add shared/formatDuration.ts shared/test/formatDuration.spec.ts
git commit -m "feat: format a duration in milliseconds for log lines"
```

## Acceptance criteria coverage

All in Task 1.

| Criterion | Covered by |
| --- | --- |
| 1 | cases 0, 250, 999 |
| 2 | case 999.9 |
| 3 | cases 1000, 1500, 2000 |
| 4 | cases 1999, 59999 |
| 5 | cases 60000, 125000 |
| 6 | case 119999 |
| 7 | case 3600000 |
| 8 | the `RangeError` cases |
| 9 | only the two new files are created; `git status` before the commit shows nothing else |
