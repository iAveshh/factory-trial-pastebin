# Plan: Trim trailing zeros in formatted sizes

Tier: medium. Spec: `factory-evidence/issue-23/spec.md`. Test command: `npm run test:factory`. Typecheck: `npm run typecheck`.

## Task 1: Trim zeros in formatSize, tests first

Files: `frontend/test/utils.spec.ts`, `frontend/utils/utils.ts`

1. Write the failing tests first in `frontend/test/utils.spec.ts`:
   - Update existing assertions: "1.00 KB" -> "1 KB", "1.00 MB" -> "1 MB", "1.00 GB" -> "1 GB", "1023.50 GB" -> "1023.5 GB", "1.00 TB" -> "1 TB", "1.50 TB" -> "1.5 TB", "2.00 TB" -> "2 TB", "1024.00 TB" -> "1024 TB".
   - Add new cases: `formatSize(1536)` is "1.5 KB"; `formatSize(2 * 1024 * 1024)` is "2 MB"; `formatSize(1.25 * 1024 ** 3)` is "1.25 GB"; `formatSize(1100)` is "1.07 KB"; `formatSize(500)` is "500 Bytes" (not covered today). Existing byte cases (0, 1, 2, 1023) stay.
2. Run `npm run test:factory`. Expected: the updated and new size assertions fail (code still prints two decimals); byte assertions pass.
3. Implement in `frontend/utils/utils.ts`: in the KB, MB, GB and TB return lines (currently lines 30-36), replace `(x).toFixed(2)` with `Number((x).toFixed(2))` inside the template string, e.g. `` `${Number((size / 1024).toFixed(2))} KB` ``. Keep branching, thresholds and byte outputs unchanged. Keep the existing style (no semicolons, double quotes, 2-space indent) so the workflow's `pnpm fmt` leaves it unchanged; the build does not run `pnpm fmt` itself.
4. Run `npm run test:factory`. Expected: all tests pass.
5. Run `npm run typecheck`. Expected: no errors.
6. Commit: `fix: trim trailing zeros in formatSize` (tests and fix in one commit, so the tree is green).

## Acceptance criteria mapping

- 1536 -> "1.5 KB", 2 MB, 1.25 GB, 1100 -> "1.07 KB", byte cases (0, 1, 500): new tests and implementation in Task 1.
- Existing TB and boundary tests updated to trimmed form and passing: Task 1.

## Notes

- No caller edits needed; `verifyFileSize` and the components pick up the change.
- The spec search found no other code matching the old "X.00" text.
