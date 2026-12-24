# Plan: count the lines of a paste (issue-161, #161, KAN-20)

Tier: medium. One task. Spec: `zforge-evidence/issue-161/spec.md`.

**Goal:** add the pure helper `countLines(text: string): number` in `shared/`, with unit tests. Nothing imports it yet.

**Constraints**

- No new dependencies.
- No change under `worker/` or `frontend/`.
- `\n` is the only line break; one trailing `\n` does not start a new line; the empty string has 0 lines.
- One pass over the string, without copying or splitting it.
- The package is ESM with `module: node16`, so the test imports `../countLines.js`.

## Task 1: `countLines` helper

**Files**

- Create: `shared/countLines.ts`
- Create: `shared/test/countLines.spec.ts`

**Interface:** produces `export function countLines(text: string): number`.

**Acceptance criteria covered:** 1, 2, 3, 4, 5, and the two statements under Assumptions.

- [ ] **Step 1: write the failing test** in `shared/test/countLines.spec.ts`:

```ts
import { expect, test } from "vitest"
import { countLines } from "../countLines.js"

test("the empty string has no lines", () => {
  expect(countLines("")).toStrictEqual(0)
})

test("one newline at the end does not start a new line", () => {
  expect(countLines("a")).toStrictEqual(1)
  expect(countLines("a\n")).toStrictEqual(1)
})

test("each newline between text separates lines, including empty ones", () => {
  expect(countLines("a\nb")).toStrictEqual(2)
  expect(countLines("a\n\nb")).toStrictEqual(3)
})

test("CRLF counts as one line break", () => {
  expect(countLines("a\r\nb\r\n")).toStrictEqual(2)
})

test("only LF breaks a line, and only one trailing LF is absorbed", () => {
  expect(countLines("a\rb")).toStrictEqual(1)
  expect(countLines("\n")).toStrictEqual(1)
  expect(countLines("a\n\n")).toStrictEqual(2)
})
```

- [ ] **Step 2: run the test and see it fail**

Run: `npm run test:factory`

Expected: FAIL. `shared/test/countLines.spec.ts` cannot resolve `../countLines.js`; every other test file passes.

- [ ] **Step 3: write the implementation** in `shared/countLines.ts`:

```ts
// Number of lines in a text. LF is the only line break (so CRLF counts once),
// and one LF at the very end closes the last line without starting another.
export function countLines(text: string): number {
  if (text === "") return 0
  let lineFeeds = 0
  for (let i = text.indexOf("\n"); i !== -1; i = text.indexOf("\n", i + 1)) lineFeeds++
  return text.endsWith("\n") ? lineFeeds : lineFeeds + 1
}
```

- [ ] **Step 4: run the tests**

Run: `npm run test:factory`

Expected: PASS, including the 5 tests in `shared/test/countLines.spec.ts`.

- [ ] **Step 5: run the check command**

Run: `npm run check:factory`

Expected: passes (`eslint .` and `tsc --noEmit` report no errors).

- [ ] **Step 6: commit**

```bash
git add shared/countLines.ts shared/test/countLines.spec.ts
git commit -m "feat: add a countLines helper (KAN-20, issue-161)"
```
