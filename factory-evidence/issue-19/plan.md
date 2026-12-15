# Plan: show sizes of 1 TB and more in TB (issue-19)

Tier: medium
Spec: `factory-evidence/issue-19/spec.md` (approved)

## Scope

One pure display function, `formatSize` in `frontend/utils/utils.ts` (lines 24-36), and its tests in `frontend/test/utils.spec.ts`. No other file changes. No new dependency. No production code is written in this stage.

## Allowed commands

Only these project commands are used by the build:

- `npx --yes pnpm@10 install --frozen-lockfile` (install, if `node_modules` is missing)
- `npm run test:factory` (vite build of the frontend, then `vitest run`)
- `npm run typecheck` (`tsc --noEmit`)

`pnpm fmt` is not run by the build (not in the allowed list); it is run by the workflow/CI. To keep it diff-free, new code copies the existing style exactly: 2-space indent, double quotes, no semicolons, template literals, lines under the existing print width.

## Task 1: guard the under-1-TB outputs (regression tests, green before and after)

Covers acceptance criteria 3 and 4.

- File: `frontend/test/utils.spec.ts`.
- Test to add, inside `describe("formatSize", ...)`, after the existing "keeps the KB, MB and GB outputs" test:

  ```ts
  it("keeps sizes under 1 TB in GB", () => {
    expect(formatSize(1073741824)).toBe("1.00 GB")
    expect(formatSize(1098974756864)).toBe("1023.50 GB")
  })
  ```

  Criterion 4 (`0`, `1`, `1023`, `1024`, `1048576`) is already asserted by the existing tests; leave them unchanged.
- Command: `npm run test:factory`
- Expected: passes (this test is green already; it pins current behaviour so Task 2 cannot regress it). All existing tests pass.
- Implementation step: none (test only).
- Commit: `test(frontend): pin formatSize GB output below 1 TB (issue-19)`

## Task 2: show sizes of 1 TB and more in TB (tests first)

Covers acceptance criteria 1, 2 and 5.

1. Write the failing test first. File: `frontend/test/utils.spec.ts`, inside the same `describe`, after the Task 1 test:

   ```ts
   it("formats sizes of 1 TB and more in TB", () => {
     expect(formatSize(1099511627776)).toBe("1.00 TB")
     expect(formatSize(1649267441664)).toBe("1.50 TB")
     expect(formatSize(2199023255552)).toBe("2.00 TB")
     expect(formatSize(1125899906842624)).toBe("1024.00 TB")
   })
   ```

2. Command: `npm run test:factory`
   Expected: FAILS on the new test only, first with `expected '1024.00 GB' to be '1.00 TB'`. All other tests pass. This confirms criterion 5's "fails before".

3. Implementation. File: `frontend/utils/utils.ts`, function `formatSize`. Replace the final branch

   ```ts
     } else {
       return `${(size / 1024 / 1024 / 1024).toFixed(2)} GB`
     }
   ```

   with

   ```ts
     } else if (size < 1024 * 1024 * 1024 * 1024) {
       return `${(size / 1024 / 1024 / 1024).toFixed(2)} GB`
     } else {
       return `${(size / 1024 / 1024 / 1024 / 1024).toFixed(2)} TB`
     }
   ```

   The GB bound is strict `<` so exactly 1024^4 goes to TB (spec risk: off-by-one). No PB branch: sizes of 1024 TB and more stay in TB. Bytes/KB/MB branches, `toFixed(2)` and labels are untouched. `verifyFileSize` is not edited.

4. Command: `npm run test:factory`
   Expected: passes, including the new TB test and all existing tests ("passes after", criterion 5).

5. Command: `npm run typecheck`
   Expected: exits 0 with no errors.

6. Commit: `feat(frontend): show sizes of 1 TB and more in TB (issue-19)`

## Task 3: final verification

Covers acceptance criterion 6.

- Command: `npm run test:factory` — expected: all tests pass.
- Command: `npm run typecheck` — expected: exits 0.
- Check `git diff main --stat`: only `frontend/utils/utils.ts` and `frontend/test/utils.spec.ts` changed.
- Formatting: confirm by reading the diff that it matches the prettier style of the surrounding code (no semicolons, double quotes, 2-space indent). `pnpm fmt` is run by the workflow/CI, which is the gate for "no diff".
- Commit: none (no file changes), unless a style fix is needed: `style(frontend): match formatting (issue-19)`.

## Acceptance criteria map

| Criterion | Task |
| --- | --- |
| 1. `1099511627776` → `1.00 TB` | 2 |
| 2. `2199023255552` → `2.00 TB`, `1649267441664` → `1.50 TB`, `1125899906842624` → `1024.00 TB` | 2 |
| 3. `1073741824` → `1.00 GB`, `1098974756864` → `1023.50 GB` | 1 |
| 4. Existing Bytes/KB/MB outputs unchanged | 1 (existing tests kept), 2 (re-run) |
| 5. Tests in `frontend/test/utils.spec.ts`; TB test fails before, passes after; existing pass | 2 |
| 6. formatting, `npm run test:factory`, `npm run typecheck` | 2, 3 |

## Risks

- Off-by-one at 1 TB: guarded by the `1099511627776` assertion.
- Formatter drift: mitigated by copying the existing line style; CI runs `pnpm fmt`.
- The `test:factory` script runs a vite build first; a build failure would surface as a test failure, not a skipped test.
