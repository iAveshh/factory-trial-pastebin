# feat: format a duration in milliseconds for log lines

## Why

Durations in plain milliseconds are hard to read for long steps.

## What changed

Planned: a `formatDuration` helper in `shared/formatDuration.ts` with tests in `shared/test/formatDuration.spec.ts`. It prints milliseconds, seconds with at most one decimal, or minutes and seconds, always truncating.

## How verified

Not built yet. The plan is to write the tests first, then run the factory test and check commands.

## Risk and rollback

A new helper with no callers. Revert the pull request to roll back.

## Out of scope

Changes in the worker or frontend, hour and day units, and localisation.
