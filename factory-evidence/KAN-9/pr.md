# Show the days left next to the paste expiry date

## Why

The paste page shows the expiry date but not how long is left, so readers have to work it out themselves. The ticket asks for the whole days left next to the date.

## What changed

- Added `formatDaysLeft(expiry, now)` in `frontend/utils/utils.ts`. It returns nothing when the expiry is in the past, "today" when less than 24 hours are left, and otherwise "in N days" (singular "in 1 day"), rounded down.
- `frontend/pages/DisplayPasteView.tsx` now renders `Expires: <date> UTC (<label>)`. A missing or invalid expiry still shows no expiry line, and an expired paste shows the date without a suffix.
- Updated the existing expiry tests for the suffix and added tests for 1 day, today, expired and the helper's boundaries, all with a fixed clock.

## How verified

- `npm run test:factory`: 40 test files, 337 tests passed, including the new helper and component tests.
- `npm run check:factory` (eslint and tsc): passed.
- Review against the spec acceptance criteria and a security review found no open issues. The pre-done checkpoint was approved by the reviewer.
- Not verified: behaviour in a real browser or deployed environment, and hydration across a day boundary.
- The factory formats the change's files.

## Risk and rollback

Low risk: one component and one helper, no API, storage or creation changes. Cached or server-rendered pages can show a count that is stale by up to the cache age, and a text mismatch on hydration is possible across a day boundary; this is accepted for a display hint. Rollback is reverting the commit.

## Out of scope

Hours, minutes or a live countdown, changes to the expiry date format, the API, stored data or paste creation.
