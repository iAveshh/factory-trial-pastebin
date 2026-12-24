# Plan: Show PB for sizes of one petabyte and more

## Overview

Change `formatSize` in `frontend/utils/utils.ts` so sizes of 1024^5 bytes and more are shown in PB. Tests go first. Test command: `npm run test:factory`. Typecheck: `npm run typecheck`. No other project commands are used.

## Task 1: Failing tests for PB and the boundary

Files: `frontend/test/utils.spec.ts`

1. In the `formats sizes of 1 TB and more in TB` test (line 63), replace `expect(formatSize(1125899906842624)).toBe("1024 TB")` with `expect(formatSize(1024 ** 5 - 1)).toBe("1024 TB")`. This pins the boundary (acceptance criteria 3 and 4). Lines 60 to 62 stay as they are.
2. Add a new test after it:
   ```ts
   it("formats sizes of 1 PB and more in PB", () => {
     expect(formatSize(1024 ** 5)).toBe("1 PB")
     expect(formatSize(1.5 * 1024 ** 5)).toBe("1.5 PB")
     expect(formatSize(1125899906842624)).toBe("1 PB")
   })
   ```
   This covers acceptance criteria 1, 2 and 5. The old "1024 TB" assertion for 1024^5 is replaced by "1 PB".
3. Run `npm run test:factory`. Expected: the new PB test fails (it gets "1024 TB"), and everything else passes.
4. Commit after Task 2 so the tree is green. Do not commit a red tree.

## Task 2: Implement the PB branch

Files: `frontend/utils/utils.ts`

1. Change the TB branch condition to `else if (size < 1024 ** 5)`. It currently ends with a bare `else`, so this makes it a bounded branch.
2. Add a final `else` returning `` `${Number((size / 1024 ** 5).toFixed(2))} PB` ``.
3. Leave the lower branches, callers and `verifyFileSize` untouched.
4. Run `npm run test:factory`. Expected: all tests pass, including the PB and boundary cases.
5. Run `npm run typecheck`. Expected: exit 0.
6. Run `pnpm fmt` if it is allowed. Otherwise keep the existing code style (no semicolons, double quotes) so the formatter check passes.
7. Commit message: `feat: show PB for sizes of one petabyte and more`. Include the test change from Task 1 in this commit.

## Acceptance criteria map

| Criterion | Task |
| --- | --- |
| 1. `formatSize(1024 ** 5)` is "1 PB" | 1, 2 |
| 2. `formatSize(1.5 * 1024 ** 5)` is "1.5 PB" | 1, 2 |
| 3. TB and GB values unchanged | 1 (existing assertions), 2 |
| 4. `1024 ** 5 - 1` returns "1024 TB" | 1, 2 |
| 5. Old assertion replaced; tests and typecheck pass | 1, 2 |

## Risks

Low. This is a pure display helper. Rollback is reverting the commit.
