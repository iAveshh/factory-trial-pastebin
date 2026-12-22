# feat: format a duration in milliseconds for log lines

## Why

Durations in plain milliseconds are hard to read for long steps.

## What changed

Added a formatDuration helper with a doc comment in shared/formatDuration.ts, with tests in shared/test/formatDuration.spec.ts. It prints whole milliseconds below one second, seconds with at most one decimal below one minute, and minutes and whole seconds from there. Values are truncated, never rounded up. A negative or non-finite input throws a RangeError. The helper has no callers yet.

## How verified

The factory test and check commands passed on the final code: 355 tests in 41 files, including 17 for formatDuration, then eslint and the TypeScript type check. Review found one low wording issue in the doc comment, which is fixed; the security review found nothing. There is no separate test for 59999.9.

- AC1: shared/test/formatDuration.spec.ts, "formats %s as %s" with 0, 250 and 999 - passed
- AC2: shared/test/formatDuration.spec.ts, "formats %s as %s" with 999.9 - passed
- AC3: shared/test/formatDuration.spec.ts, "formats %s as %s" with 1000, 1500 and 2000 - passed
- AC4: shared/test/formatDuration.spec.ts, "formats %s as %s" with 1999 and 59999 - passed
- AC5: shared/test/formatDuration.spec.ts, "formats %s as %s" with 60000 and 125000 - passed
- AC6: shared/test/formatDuration.spec.ts, "formats %s as %s" with 119999 - passed
- AC7: shared/test/formatDuration.spec.ts, "formats %s as %s" with 3600000 - passed
- AC8: shared/test/formatDuration.spec.ts, "throws a RangeError for %s" with -1, NaN, Infinity and -Infinity - passed
- AC9: manual check of the change, only the two new files and no package manifest, worker or frontend change - passed

## Risk and rollback

A new helper with no callers, so current behaviour cannot change. Revert the pull request to roll back.

## Out of scope

Changes in the worker or frontend, switching existing log lines to the helper, hour and day units, and localisation.

## Project template

### What changed

A formatDuration helper for readable durations in log lines, with tests.

### How to test

Run npm run test:factory.

- [x] The tests cover the change
