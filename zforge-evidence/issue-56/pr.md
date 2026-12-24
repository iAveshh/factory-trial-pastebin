# Add a GET /limits endpoint (issue-56)

## Why
Clients only learn the size and expiry limits from an error response. They should be able to read them before uploading.

## What changed
Added a `GET /limits` route in `worker/index.ts` returning `maxExpirationSeconds` and `maxPasteBytes`, derived from `MAX_EXPIRATION` and `R2_MAX_ALLOWED` with the parsers the service already uses. Both values are whole numbers greater than zero, with the unit in the field name only. The response is JSON with `Cache-Control: no-store`. If either setting cannot be parsed, the route answers 500 with a fixed message instead of returning null. A new test file, `worker/test/limits.spec.ts`, covers it.

## How verified
`npm run test:factory` passed after the final commit (38 files, 304 tests), and `npm run check:factory` exited 0 in the earlier workflow run. The new tests check status, headers, exact keys, whole numbers greater than zero, values matching the parsers, values following a modified env, `?x=1`, `/limits/` not being special-cased, unchanged status codes for non-GET methods, and the 500 for an unparseable setting. A review against the spec and a security review found no open issues, and the reviewer checkpoint approved. The endpoint was not run against a deployed environment.

## Risk and rollback
Low risk: read-only, no storage access, no secrets exposed. A paste keyed `limits` is no longer readable at that path. Invalid settings give a 500, as they already break uploads. Rollback is a revert.

## Out of scope
Changing any limit, exposing other settings, frontend changes.
