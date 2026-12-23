# feat: add a GET /api/time endpoint

## Why
A client cannot read the worker's clock as data. The ticket describes this as a test change that will be closed without a merge.

## What changed
Planned: the worker answers `GET /api/time` with `200`, a JSON body holding the current UTC time in ISO 8601 form under `now`, and `Cache-Control: no-store`, with tests.

## How verified
Not built yet. The plan is to write worker tests for status, headers, body shape and time value first, then run `npm run test:factory` and `npm run check:factory`.

## Risk and rollback
The endpoint is public and reveals only the server time. It reads and writes no stored data. Roll back by reverting the commit.

## Out of scope
Frontend, documentation pages, time zone or format parameters, and sign-in changes.
