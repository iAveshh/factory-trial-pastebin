# Add a POST /api/truncate endpoint (issue-104)

## Why

The frontend needs a cheap way to get a short preview of pasted text from the server.

## What changed

Planned: a new `POST /api/truncate` route in the worker that takes `{ "text", "max" }` and answers `200` with `{ "text" }` cut to at most `max` characters (counted as code points). Bad or missing fields answer `400` naming the field; a text over 10,000 characters answers `413`. A new test file `worker/test/truncate.spec.ts` covers these cases.

## How verified

Not built yet. Plan: run `npm run test:factory` with new tests for the success, `400` and `413` cases and the edge cases of the spec.

## Risk and rollback

Low risk: a new route; `POST /api/truncate` no longer creates a paste. Roll back by reverting the commit; no data migration.

## Out of scope

Any change to the frontend, sign-in or storage; ellipsis or word-boundary cutting.
