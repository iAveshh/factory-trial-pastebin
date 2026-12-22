# Format a duration in milliseconds for log lines (issue-124, #124, KAN-18)

## Problem

Log lines show durations as plain milliseconds, which is hard to read for long steps.

## Goals

- A helper `shared/formatDuration.ts` exporting `formatDuration(ms: number): string` that gives a short, readable duration for log lines.
- Tests in `shared/test/formatDuration.spec.ts`, run by the existing `Shared` vitest project.

## Non-goals

- Any change in `worker/` or `frontend/`, including switching existing log lines to the helper.
- Units above minutes (hours, days), localisation or configurable formats.
- A new dependency.

## Design

One pure function in a new file, with no imports.

1. If `ms` is not finite or is below 0, throw a `RangeError`.
2. If `ms < 1000`, return `<floor(ms)>ms`.
3. If `ms < 60000`, return the seconds truncated to one decimal (`Math.floor(ms / 100) / 10`) followed by `s`. A zero decimal is not printed.
4. Otherwise return `<m>m <s>s`, where `m = floor(ms / 60000)` and `s = floor((ms % 60000) / 1000)`.

All steps truncate and never round up, so a value never crosses into the next range: 59999 gives `59.9s`, not `60s`, and 119999 gives `1m 59s`, not `1m 60s`.

The `Shared` vitest project already includes `shared/test/**/*.spec.ts`, so no configuration changes.

## Alternatives

- Round to the nearest value: closer to the true duration, but needs extra carry handling so that 59999 does not print as `60s`.
- `Intl.DurationFormat`: built in, but its output does not match the requested format and runtime support would have to be checked.
- A duration library: ruled out by the ticket.

## Acceptance criteria

1. `formatDuration(0)` returns `0ms`, `formatDuration(250)` returns `250ms` and `formatDuration(999)` returns `999ms`.
2. A fractional input below 1000 returns whole milliseconds, truncated: `formatDuration(999.9)` returns `999ms`.
3. `formatDuration(1000)` returns `1s`, `formatDuration(1500)` returns `1.5s` and `formatDuration(2000)` returns `2s`.
4. Seconds are truncated to one decimal: `formatDuration(1999)` returns `1.9s` and `formatDuration(59999)` returns `59.9s`.
5. `formatDuration(60000)` returns `1m 0s` and `formatDuration(125000)` returns `2m 5s`.
6. Remaining seconds are truncated: `formatDuration(119999)` returns `1m 59s`.
7. An hour or more stays in minutes: `formatDuration(3600000)` returns `60m 0s`.
8. `formatDuration` throws a `RangeError` for `-1`, `NaN`, `Infinity` and `-Infinity`.
9. No dependency is added and no file in `worker/` or `frontend/` changes.

## Risks and rollback

The change is a new file with no callers, so it cannot alter current behaviour. To roll back, revert the pull request. There are no data, configuration or deployment changes. The medium tier fits.

## Assumptions

- Truncation rather than rounding is acceptable; the ticket does not say which.
- From one minute the seconds are always shown, including `0s`.
- There is no hour unit; long durations are shown as minutes.

## Open questions

None
