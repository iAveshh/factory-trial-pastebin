# Review: issue-19 (show sizes of 1 TB and more in TB)

Diff reviewed: `git diff 2a30a45 HEAD` excluding `factory-evidence/`. Changed files: `frontend/utils/utils.ts`, `frontend/test/utils.spec.ts`.

## Change

`formatSize` now bounds the GB branch with `size < 1024^4` and adds a final `else` that returns `(size / 1024^4).toFixed(2) + " TB"`. Two test cases were added.

## Spec compliance

| # | Criterion | Result |
|---|-----------|--------|
| 1 | `formatSize(1099511627776)` is `"1.00 TB"` | Met; asserted in "formats sizes of 1 TB and more in TB". Strict `<` bound sends exactly 1024^4 to TB. |
| 2 | 2 TB -> `"2.00 TB"`, 1.5 TB -> `"1.50 TB"`, 1024^5 -> `"1024.00 TB"` | Met; all three asserted. No PB branch, as the spec requires. |
| 3 | 1 GB -> `"1.00 GB"`, 1023.5 GB -> `"1023.50 GB"` | Met; asserted in "keeps sizes under 1 TB in GB". |
| 4 | 0, 1, 1023, 1024, 1048576 outputs unchanged | Met; existing tests (lines 5-22) unchanged and passing. Bytes/KB/MB/GB branches untouched. |
| 5 | New assertions in `frontend/test/utils.spec.ts`; TB test fails before and passes after | Met. Before the change the last branch was GB-only, so `1099511627776` returned `"1024.00 GB"` and the TB test would fail; commit order (test commit 96b97c6 pins GB, feat commit a678771 adds TB) is consistent with tests-first. All 6 tests in the file pass. |
| 6 | Formatting; `npm run test:factory` and `npm run typecheck` pass | Tests: 35 files / 285 tests passed, exit 0; typecheck exit 0 (`test-output.txt`, `test-result.json`). Formatting: code follows the existing style (2-space indent, no semicolons, double quotes); `pnpm fmt` is not in the allowed command list for this run, so it is left to CI. |

## Correctness and quality

- Boundary: strict `<` matches the existing KB/MB/GB pattern; no off-by-one.
- Precision: 1024^4 and 1024^5 are far below `Number.MAX_SAFE_INTEGER`; the division and `toFixed(2)` give exact results for the tested values.
- Callers (`verifyFileSize` and display components) only render the returned string; no type or signature change.
- No dead code, no unrelated changes, no new dependencies.

## Findings

1. Minor (non-blocking): `formatSize(1073741824)` is asserted in both the pre-existing "keeps the KB, MB and GB outputs" test and the new "keeps sizes under 1 TB in GB" test. Resolution: accepted as is; the duplication was noted and accepted at the post-plan checkpoint, it makes the new test self-describing, and removing it would be churn.
2. Known out-of-scope quirk: values just below 1 TB (e.g. 1099511627775) render as `"1024.00 GB"` due to `toFixed(2)` rounding. Resolution: explicitly a non-goal in the spec (same behaviour at KB/MB boundaries); no change.

No blocking findings. `/code-review` and `/simplify` were not run as separate commands; the review above was done by reading the full diff.

Verdict: ready for human review.
