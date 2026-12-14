# Review: issue-15 (PR 16), tier medium

Diff reviewed: `git diff 8fc66dc...HEAD` (base commit 8fc66dc; `main` is not a local ref in this checkout).
Files changed: `frontend/utils/utils.ts`, `frontend/test/utils.spec.ts` (new).

## Spec compliance (spec.md acceptance criteria)

1. `formatSize(0)` returns `"0 Bytes"`: met. The `!size` guard now returns `"0 Bytes"`. Covered by `utils.spec.ts` "formats zero as 0 Bytes".
2. `formatSize(1)` returns `"1 Byte"`: met. New `size === 1` branch. Covered by "formats one byte as 1 Byte".
3. `formatSize(2)` is `"2 Bytes"` and `formatSize(1023)` is `"1023 Bytes"`: met, covered by "keeps the plural Bytes label for 2 and 1023".
4. KB, MB and GB outputs unchanged (`"1.00 KB"`, `"1.00 MB"`, `"1.00 GB"`): met, covered by "keeps the KB, MB and GB outputs". The KB, MB and GB branches are unchanged in the diff.
5. New unit test in a new utils spec covering criteria 1 to 4: met. The test file is `frontend/test/utils.spec.ts`. Fail-before-change was not re-run in this stage; the build run recorded the test commit (6ae269b) before the fix commit (7e0935b), so the ordering is visible in git history.
6. Test and typecheck: `npm run test:factory` and `npm run typecheck` both exit 0 (see `test-result.json` and `test-output.txt`: 35 files, 283 tests passed). `pnpm fmt` was NOT run in this stage because it is not an allowed command for this run. Formatting is therefore not independently verified here; see open item below.

## Correctness

- The `!size` guard also catches `NaN` and `undefined`, which now display as `"0 Bytes"` instead of `"0"`. The spec's assumption states no caller reaches those values in practice. Accepted.
- The `size === 1` check comes after the falsy guard and before the `< 1024` branch, so it cannot shadow the 0 case. Correct.
- Non-integer sizes between 0 and 1 (for example 0.5) would go to `size < 1024` and show `0.5 Bytes`, as before. Callers pass integer byte counts, so this is unchanged behaviour and out of scope.
- No change to `verifyFileSize` logic; its message changes only through `formatSize`, as the spec allows.

## Code quality

- No dead code. The diff is two lines in the function plus one test file.
- No unrelated changes. No backend, API, shared, workflow or factory files are touched.
- Test names match the spec's criteria. Assertions use exact strings.

## Edge cases and error paths

- Zero, one, plural, and the KB, MB and GB boundaries are all covered by tests.
- Negative sizes are out of scope per the spec and are not changed.

## Findings and resolution

- No blocking findings.
- Open item (non-blocking for the code): `pnpm fmt` leaves no diff (spec criterion 6) was not run in the verify stage. A human or CI should confirm formatting. CI rejects unformatted files per AGENTS.md.
