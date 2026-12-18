# Add a GET /limits endpoint (issue-56, #56)

## Problem
Clients learn the service's size and expiry limits only from an error response, after an upload has already failed.

## Goals
- A client can read the maximum paste size and maximum expiration before uploading.
- The values come from the settings the service already enforces (`MAX_EXPIRATION`, `R2_MAX_ALLOWED`), so they cannot drift from enforcement.
- The unit of each limit is carried by the field name only; the values are plain numbers with no unit text.

## Non-goals
- Changing any limit or how limits are enforced.
- Exposing other settings (default expiration, thresholds, auth).
- Frontend or docs-page changes beyond a short mention in the API doc if cheap.

## Design
Add a `GET` branch for the exact pathname `/limits` in `handleNormalRequest` in `worker/index.ts`, next to `/health` and `/version`. It returns status 200 with a JSON body:

`{ "maxExpirationSeconds": <number>, "maxPasteBytes": <number> }`

- `maxExpirationSeconds = parseExpiration(env.MAX_EXPIRATION)!` (the same call `handleWrite` and `handleMPU` use to enforce the limit).
- `maxPasteBytes = parseSize(env.R2_MAX_ALLOWED)!` (the same call `handleMPU` uses).
- Units live in the field names (`Seconds`, `Bytes`) only. Both values are JSON numbers, never strings such as `"90d"` or `"256M"`, and no extra unit fields or text are added.
- Headers: `Content-Type: application/json` and `Cache-Control: no-store`. The existing CORS header is added by `handleRequest`.
- The two field names are kept exactly as written (owner's note).
- Only the exact path `/limits` is special-cased, as for `/version`; other methods keep their current behaviour. A paste with the key `limits` can no longer be read via `GET /limits`, the same trade-off already made for `health` and `version`.

## Alternatives
- Put the limits into `/version` or `/health`: rejected, it changes existing response shapes.
- Return the raw strings (`90d`, `256M`): rejected, the ticket asks for numbers and units belong in the field names.
- Add a separate `unit` field or string values like `"256 bytes"`: rejected, the owner wants units in the field names only.
- Serve a static JSON file: rejected, the values are per-deployment configuration.

## Acceptance criteria
- `GET /limits` returns 200 with a JSON body whose `maxExpirationSeconds` and `maxPasteBytes` are numbers.
- Both values are whole numbers (`Number.isInteger`) greater than zero.
- The body has exactly the two keys `maxExpirationSeconds` and `maxPasteBytes`, and no value is a string (no unit text).
- Those numbers equal `parseExpiration(env.MAX_EXPIRATION)` and `parseSize(env.R2_MAX_ALLOWED)`; a test with a modified env confirms the values follow the settings.
- The response has `Content-Type: application/json` and `Cache-Control: no-store`.
- `GET /limits?x=1` also answers with the limits; `GET /limits/` is not special-cased (it behaves as `/version/` does today), and non-GET methods on `/limits` keep their pre-change status codes.
- Existing tests keep passing and a new test file covers the endpoint, following `worker/test/version.spec.ts`.

## Risks and rollback
- Low risk: a read-only endpoint, no storage access, no secrets exposed (the limits are already disclosed in error messages and docs). Tier medium looks right.
- Reserved path: a paste whose key is `limits` becomes unreachable via `GET /limits`. Pastes get generated keys, so impact is expected to be negligible; custom names are the only exposure.
- The `!` assertions throw if the settings are invalid; that yields a 500, but the same misconfiguration already breaks uploads.
- Rollback: revert the commit; nothing is persisted.

## Assumptions
- `parseSize` and `parseExpiration` in `shared/parsers` return numbers (bytes, seconds) for the configured values, and the deployed settings are positive whole numbers once parsed.
- Size is reported in bytes using the same units `parseSize` applies for enforcement.
- The ticket text is the full scope; the owner's comments ask to keep the field names and to carry units in field names only.

## Open questions
None
