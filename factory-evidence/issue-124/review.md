# Review of issue-124

Reviewed by reading the change (shared/formatDuration.ts and shared/test/formatDuration.spec.ts) and the later commit that added a doc comment. On the current code, "npm run test:factory" passed (41 test files, 355 tests) and "npm run check:factory" (eslint and type check) passed.

## Spec compliance

- Criteria 1 to 8: each has matching cases in shared/test/formatDuration.spec.ts.
- Criterion 9: the change holds only the two files above; no package manifest, lockfile, worker or frontend change.

## Correctness and quality

- Ranges are contiguous and every step truncates, so no output can read 60s or 1m 60s.
- A fractional value just below a minute (59999.9) gives 59.9s by the same expression as the 59999 case; no separate test.
- Negative zero is accepted and prints 0ms.
- No dead code, no unrelated changes, matches the plan.

## Findings

- Low, fixed and committed: the doc comment said seconds have "one decimal", but 2000 prints as 2s. It now says "at most one decimal".

No open findings.
