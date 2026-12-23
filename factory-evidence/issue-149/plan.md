# Implementation plan: shorten long strings for log lines (issue-149, KAN-14)

Spec: `factory-evidence/issue-149/spec.md`. Tier: medium. One task, two new files, no existing file changes.

**Goal:** add the pure helper `truncateForLog(text: string, max: number): string`, with tests, and no caller.

**Commands:** `npx --yes pnpm@10 install --frozen-lockfile`, `npm run test:factory`, `npm run check:factory`. No configuration changes: Vitest already includes `shared/test/**/*.spec.ts` and `tsconfig.json` includes `shared/**/*`.

## Task 1: `truncateForLog` helper (criteria 1 to 4)

**Files**

- Create: `shared/test/truncate.spec.ts`
- Create: `shared/truncate.ts`

**Step 1: install dependencies**

Run: `npx --yes pnpm@10 install --frozen-lockfile`
Expected: exits 0.

**Step 2: write the failing test** in `shared/test/truncate.spec.ts`

```ts
import { expect, test } from "vitest"
import { truncateForLog } from "../truncate.js"

test("truncateForLog shortens a string longer than max", () => {
  expect(truncateForLog("abcdef", 3)).toStrictEqual("abc...")
})

test("truncateForLog keeps a string of length max", () => {
  expect(truncateForLog("abc", 3)).toStrictEqual("abc")
})

test("truncateForLog keeps an empty string with max 0", () => {
  expect(truncateForLog("", 0)).toStrictEqual("")
})
```

**Step 3: run the test and see it fail**

Run: `npm run test:factory`
Expected: fails; `shared/test/truncate.spec.ts` cannot resolve `../truncate.js`. All other tests pass.

**Step 4: implement** `shared/truncate.ts`

```ts
// Shortens a long string for a log line. Lengths are UTF-16 code units; a shortened result is max + 3 long.
export function truncateForLog(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max)}...`
}
```

**Step 5: verify**

Run: `npm run test:factory`
Expected: passes, including the three tests in `shared/test/truncate.spec.ts`.

Run: `npm run check:factory`
Expected: passes (eslint and `tsc --noEmit`).

**Step 6: commit**

`git add shared/truncate.ts shared/test/truncate.spec.ts`

Commit message: `feat: add truncateForLog helper for long log strings (KAN-14, issue-149)`

## Criteria coverage

| Criterion | Task 1 |
| --- | --- |
| 1. `("abcdef", 3)` returns `"abc..."` | first test |
| 2. `("abc", 3)` returns `"abc"` | second test |
| 3. `("", 0)` returns `""` | third test |
| 4. tests pass in `npm run test:factory` | step 5 |
