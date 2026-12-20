# Show the days left before expiry (KAN-9, KAN-9)

## Problem

The paste page shows the expiry date ("Expires: 2026-12-27 UTC") but not how long is left, so readers must work it out themselves.

## Goals

- Show the whole days left after the expiry date, for example "Expires: 2026-12-27 UTC (in 3 days)".
- Show "(today)" when less than a day is left.

## Non-goals

- No change to the expiry date format, the API, the stored data or paste creation.
- No hours, minutes or live countdown.
- No other changes (the ticket is a factory acceptance test).

## Design

Frontend only, in `frontend/pages/DisplayPasteView.tsx`, where `expireDate` is computed from `expireAt` (line ~162) and rendered at line ~223.

- Add a small pure helper (exported for tests) that takes the expiry `Date` and a `now` `Date` and returns a label: `ms = expiry - now`; if `ms < 0` return nothing; if `ms < 24h` return "today"; otherwise `n = floor(ms / 24h)` and return "in n days" ("in 1 day" for n = 1).
- Render `Expires: <date> UTC (<label>)` in the same `<p>`. When the date is invalid or missing nothing is shown, as today.
- `now` comes from `Date.now()` at render. The expiry text stays on the first render (no effect needed), matching the existing server-render test.

## Alternatives

- Rounding up (`ceil`) instead of `floor`: rejected because a paste expiring in 2.5 days would read "in 3 days", overstating the time left.
- Computing in a `useEffect`: rejected because the existing behaviour and test require the expiry on the first render (`renderToString` runs no effects).
- Calendar-day difference in UTC: rejected as more complex and not what the ticket describes ("within a day").

## Acceptance criteria

- A paste expiring in 3 days (now + 3 × 24 h) renders "Expires: <date> UTC (in 3 days)".
- A paste expiring in 1 day renders "(in 1 day)".
- A paste expiring in less than 24 h renders "(today)".
- A paste already past its expiry shows the date without a suffix and does not throw.
- A missing, empty or invalid `expireAt` still shows no expiry line and does not throw.
- The existing expiry tests are updated for the suffix and pass; new tests cover the cases above with a fixed clock.

## Risks and rollback

- Low risk, one component, tier medium is adequate. Rollback is reverting the commit.
- Cached paste pages (`CACHE_PASTE_AGE`) and server-rendered markup can show a count that is up to the cache age stale, and a hydration text mismatch is possible across a day boundary. Acceptable for a display hint.
- Tests must use a fixed clock to avoid flakiness around the 24 h boundary: fake timers (`vi.useFakeTimers` with `vi.setSystemTime`) for component tests, and the explicit `now` argument for the helper. Exactly 0 ms left reads "today".
- The ticket text contained no instructions beyond the requirements.

## Assumptions

- "Days left" is whole days rounded down; exactly 24 h left reads "in 1 day".
- The user's wording "(in 3 days)" and "(today)" is the exact output, with "in 1 day" in the singular.
- Already expired pastes show no suffix, since the ticket does not specify this.

## Open questions

None
