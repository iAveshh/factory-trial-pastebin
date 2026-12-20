# Show the days left before expiry

## Why

Readers see the expiry date on the paste page but not how long is left.

## What changed

Planned: a small helper in the paste view that computes whole days left and appends "(in N days)", "(in 1 day)" or "(today)" after the expiry date. Frontend only.

## How verified

Not built yet. Plan: unit tests with a fixed clock for 3 days, 1 day, under a day, past expiry and invalid dates, plus the updated existing expiry tests.

## Risk and rollback

Low risk, one component. Roll back by reverting the commit. Cached pages may show a slightly stale count.

## Out of scope

Hours or live countdown, API or storage changes, any other change.
