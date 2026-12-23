# End to end, issue-157

`clampNumber` has no caller (a spec non-goal), so no HTTP route or page can exercise acceptance criteria 1 to 4. The app was only smoke-checked.

## App smoke check: pass
- `review http GET /` returned HTTP 200 with the home page.
- `review screenshot / 1` shows the home page rendering normally (`review-e2e-1.png`).

## Criteria
These were not exercised end to end. Each was checked against `shared/clamp.ts` and the factory's test run (`test-output.txt`).

1. `clampNumber(5, 1, 10)` returns `5`: not reachable through the app; covered by its unit test, which is in a file that passed.
2. `clampNumber(-3, 1, 10)` returns `1`: not reachable through the app; same evidence.
3. `clampNumber(42, 1, 10)` returns `10`: not reachable through the app; same evidence.
4. Tests pass in `npm run test:factory`: a test run, not an app behaviour; `test-output.txt` shows the 3 tests passing.

Counts in `e2e.json` cover the smoke check only.
