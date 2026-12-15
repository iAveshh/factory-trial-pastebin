# Review

## Test results
`npm run test:factory && npm run typecheck` exited 0 (test-result.json).

## Spec compliance
- formatSize(1536) = "1.5 KB": covered by test, met.
- formatSize(2 MiB) = "2 MB": covered, met.
- formatSize(1.25 GiB) = "1.25 GB": covered, met.
- formatSize(1100) = "1.07 KB": covered, met.
- 0, 1 and 500 bytes unchanged: covered (500 added), met.
- TB and boundary tests updated to trimmed form: met.

## Correctness and quality
- The change wraps each toFixed(2) in Number(), which trims trailing zeros and keeps the rounding. Thresholds and callers are untouched.
- Integers are not affected, since the numeric conversion cannot strip zeros from "100".
- No dead code and no unrelated changes. The diff touches only utils.ts and utils.spec.ts.

## Findings
None requiring changes. For very large values, Number() could switch to exponent notation at 1e21 or more. That is unreachable for file sizes (TB scale), so it is not an issue.
