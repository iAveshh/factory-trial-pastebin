# Add a GET /limits endpoint (issue-56)

## Why
Clients only learn the size and expiry limits from an error response. They should be able to read them before uploading.

## What changed
Planned: a `GET /limits` route in `worker/index.ts` returning `maxExpirationSeconds` and `maxPasteBytes`, derived from `MAX_EXPIRATION` and `R2_MAX_ALLOWED` with the parsers the service already uses. Both values are whole numbers greater than zero, with the unit in the field name only. The response is JSON with `Cache-Control: no-store`. A new worker test covers it.

## How verified
Not built yet. Plan: a new worker test for status, headers, exact keys, whole numbers greater than zero, and values following the settings, plus the existing test suite.

## Risk and rollback
Low risk: read-only, no storage access. A paste keyed `limits` is no longer readable at that path. Rollback is a revert.

## Out of scope
Changing any limit, exposing other settings, frontend changes.
