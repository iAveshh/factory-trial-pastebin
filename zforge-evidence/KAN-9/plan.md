# Plan: show the days left before expiry (KAN-9)

Tier: medium. Frontend only. Tests run with `npm run test:factory`. No formatting step (the factory formats).

Files: `frontend/utils/utils.ts` (helper next to `formatSize`), `frontend/pages/DisplayPasteView.tsx` (render), `frontend/test/utils.spec.ts`, `frontend/test/displayView.spec.tsx`, `frontend/test/display.spec.tsx`.

## Task 1: `formatDaysLeft` helper (criteria: 3 days, 1 day, today, past, no throw)

1. Write failing tests first in `frontend/test/utils.spec.ts` (new `describe("formatDaysLeft")`, explicit `now` argument, `now = new Date("2026-12-24T10:00:00.000Z")`):
   - expiry now + 3 × 24 h returns `"in 3 days"`
   - expiry now + 24 h returns `"in 1 day"`
   - expiry now + 2.5 days returns `"in 2 days"` (floor)
   - expiry now + 24 h − 1 ms returns `"today"`
   - expiry equal to now (0 ms) returns `"today"`
   - expiry now − 1 ms returns `null`
2. Run `npm run test:factory`. Expected: the new tests fail (`formatDaysLeft` is not exported).
3. Implement in `frontend/utils/utils.ts`: `export function formatDaysLeft(expiry: Date, now: Date): string | null`. `ms = expiry.getTime() - now.getTime()`. If `ms < 0` return null. If `ms < 86_400_000` return "today". Otherwise `n = Math.floor(ms / 86_400_000)` and return `in ${n} day` plus `s` when n ≠ 1.
4. Run `npm run test:factory`. Expected: all pass.
5. Commit: `KAN-9 Add formatDaysLeft helper`.

## Task 2: render the suffix in `DisplayPasteView` (criteria: suffix cases, invalid or missing expireAt, updated existing tests)

1. Update the existing tests first and add the new ones (they fail until step 3). In `frontend/test/displayView.spec.tsx`, use `vi.useFakeTimers()` with `vi.setSystemTime(new Date("2026-12-24T10:00:00.000Z"))` in the expiry describe (`beforeEach`), and `vi.useRealTimers()` in `afterEach`.
   - The existing "2026-12-27T10:00:00.000Z" cases now read `Expires: 2026-12-27 UTC (in 3 days)`: the first test, and the loading test.
   - New: expireAt now + 24 h gives `(in 1 day)`.
   - New: expireAt now + 5 h gives `(today)`.
   - New: expireAt now − 1 h shows exactly `Expires: <date> UTC` with no suffix, and does not throw.
   - The missing, empty and invalid cases stay unchanged: no expiry line.
2. In `frontend/test/display.spec.tsx`, update the two assertions (lines ~423 and ~432) to `Expires: 2026-12-27 UTC (in 3 days)`. Use fake timers set to `2026-12-24T10:00:00.000Z` in those two tests, restoring real timers afterwards. The `renderToString` test needs no effects.
3. Run `npm run test:factory`. Expected: the new and updated tests fail.
4. Implement in `frontend/pages/DisplayPasteView.tsx`: import `formatDaysLeft` from `../utils/utils.js` (the existing import line already takes `formatSize`). After `expireDate` (line ~163), compute `const daysLeft = expireDate && expireTime ? formatDaysLeft(expireTime, new Date()) : null`. Render `{`Expires: ${expireDate} UTC${daysLeft ? ` (${daysLeft})` : ""}`}` in the same `<p>` with the same classes. No effect and no state.
5. Run `npm run test:factory`, then `npm run check:factory`. Expected: both pass.
6. Commit: `KAN-9 Show the days left next to the expiry date`.

## Criteria mapping

- 3 days: Tasks 1 and 2.
- 1 day: Tasks 1 and 2.
- Under 24 h reads "today": Tasks 1 and 2.
- Already expired, no suffix and no throw: Tasks 1 and 2.
- Missing, empty or invalid `expireAt`: existing tests in Task 2 (unchanged and still passing).
- Existing expiry tests updated and passing, new tests use a fixed clock: Task 2.
