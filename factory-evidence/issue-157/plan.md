# Plan: clamp a number to a range (issue-157, #157, KAN-14)

Spec: `factory-evidence/issue-157/spec.md`. Tier: medium. One task. Two new files, no existing file changes, no caller.

## Acceptance criteria coverage

| Criterion | Task |
| --- | --- |
| 1. `clampNumber(5, 1, 10)` returns `5` | Task 1 |
| 2. `clampNumber(-3, 1, 10)` returns `1` | Task 1 |
| 3. `clampNumber(42, 1, 10)` returns `10` | Task 1 |
| 4. Tests in `shared/test/clamp.spec.ts` pass in `npm run test:factory` | Task 1 |

## Task 1: add `clampNumber` with its tests

Files:
- Create: `shared/test/clamp.spec.ts`
- Create: `shared/clamp.ts`

Step 1. If dependencies are not installed, run `npx --yes pnpm@10 install --frozen-lockfile`. Expected: it completes without changing `pnpm-lock.yaml`.

Step 2. Write the failing test in `shared/test/clamp.spec.ts`:

```ts
import { expect, test } from "vitest"
import { clampNumber } from "../clamp.js"

test("clampNumber returns a value inside the range unchanged", () => {
  expect(clampNumber(5, 1, 10)).toStrictEqual(5)
})

test("clampNumber returns min for a value below the range", () => {
  expect(clampNumber(-3, 1, 10)).toStrictEqual(1)
})

test("clampNumber returns max for a value above the range", () => {
  expect(clampNumber(42, 1, 10)).toStrictEqual(10)
})
```

Step 3. Run `npm run test:factory`. Expected: fails, only because `shared/test/clamp.spec.ts` cannot resolve `../clamp.js`.

Step 4. Implement `shared/clamp.ts`:

```ts
export function clampNumber(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}
```

Step 5. Run `npm run test:factory`. Expected: passes, including the three `clampNumber` tests.

Step 6. Run `npm run check:factory` (ESLint and type check). Expected: passes.

Step 7. Commit both files with the message `feat: add a clampNumber helper (KAN-14, issue-157)`.
