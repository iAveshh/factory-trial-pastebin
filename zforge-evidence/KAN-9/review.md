# Review KAN-9

## Spec compliance

- 3 days ahead renders "(in 3 days)": met (display.spec.tsx, displayView.spec.tsx).
- 1 day ahead renders "(in 1 day)": met (displayView.spec.tsx, utils.spec.ts).
- Under 24 h renders "(today)": met (displayView.spec.tsx, utils.spec.ts).
- Already expired shows the date with no suffix and does not throw: met (displayView.spec.tsx).
- Missing or invalid `expireAt` shows no expiry line: unchanged, existing tests still pass.
- Existing expiry tests updated and new tests use a fixed clock: met.

## Findings

- No correctness, quality or scope issues found. The change is limited to `formatDaysLeft` in `frontend/utils/utils.ts`, one render change in `DisplayPasteView.tsx` and tests.
- Observation, not fixed (accepted in the spec): cached or server-rendered pages can show a count that is stale by up to the cache age.

## Test results

`npm run test:factory`: 40 files, 337 tests passed. `npm run check:factory` (eslint and tsc): exit 0.

## Open findings

None.
