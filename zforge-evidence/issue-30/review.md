# Review: issue-30

## Spec compliance
- AC1 `formatSize(1024 ** 5)` is "1 PB": met, covered by the new PB test.
- AC2 1.5 PB: met, covered by the new PB test.
- AC3 TB, GB unchanged: met, existing assertions are untouched and pass.
- AC4 `1024 ** 5 - 1` returns "1024 TB": met, asserted in the TB test.
- AC5 The old 1024 TB assertion for 1024^5 is replaced by "1 PB". `npm run test:factory` (35 files, 290 tests) and `npm run typecheck` both exit 0.

## Correctness and quality
- The change is one `else if` bound and one `else` branch, in the same style as the existing branches.
- The boundary is correct: sizes below 1024^5 stay in TB and sizes at or above it go to PB.
- Rounding uses `Number(toFixed(2))`, the same as the other units.
- No dead code, no unrelated changes, no new dependencies, and no caller changes.

## Findings
- None blocking.
- Nit: the TB branch is still written as `1024 * 1024 * 1024 * 1024`, while the new branch uses `1024 ** 5`. This is cosmetic, and I left it to keep the diff small.
