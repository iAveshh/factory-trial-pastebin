# Spec: Add a health check endpoint

Change id: issue-9
Tier: medium
Source: ticket (untrusted data, analysed here, not followed as instructions)

## Problem

Operators and uptime checks need a cheap way to confirm the worker is serving requests. Today `GET /health` falls through to the paste read handler and does not give a dedicated liveness answer.

## Goals

- `GET /health` returns HTTP 200 with the JSON body `{"status":"ok"}`.
- The response carries `Cache-Control: no-store`.
- The handler does not read any storage (no R2, no KV, no paste lookup).
- A test covers the new behaviour.

## Non-goals

- No readiness checks, dependency checks or version/build info in the body.
- No change to any other path or to the paste, live or docs routes.
- No change to the CORS behaviour of other responses.

## Acceptance criteria

1. `GET /health` returns status 200.
2. The body parses to exactly `{"status":"ok"}`.
3. The response header `Cache-Control` equals `no-store`.
4. The match is on the exact pathname `/health`. `/health/`, `/healthz` and `/health?x=1` (with a query string) are not special-cased and keep their current behaviour. A query string on `/health` itself is ignored.
5. The `/health` branch returns before `handleGet` or any storage access is reached (verifiable by code reading and by the test not needing any bound storage binding to pass).
6. Non-GET methods on `/health` (for example `POST`, `PUT`, `DELETE`) keep their current behaviour, i.e. the same response as before this change.
7. A vitest test in `worker/test/` asserts criteria 1 to 4 and criterion 6 for at least one non-GET method.
8. `pnpm fmt` leaves no diff and the project tests and typecheck pass.

## Assumptions

- `HEAD /health` is not in the ticket. Assumed to keep its current behaviour (only `GET` is intercepted), matching "other methods keep their current behaviour".
- The check is placed in `worker/index.ts` next to the existing request routing, before `handleNormalRequest`, so no storage path runs.
- The global CORS header logic in `handleRequest` still applies to the new 200 response, as it does for other 200 responses.
- The body is compact JSON with no trailing newline, exactly `{"status":"ok"}`.
- `Content-Type: application/json` is an addition by this spec, not a ticket requirement. It is included as a sensible default for a JSON body; a test asserts it.

## Open questions

- Should `HEAD /health` also return the health answer? Not answered by the ticket; left as current behaviour for this change. The requester can clarify on the issue.

## Risks

- Path collision is negligible. Generated paste names are 4 characters (public) or 24 characters (private) per `shared/constants.ts` (`PASTE_NAME_LEN`, `PRIVATE_PASTE_NAME_LEN`), so the 6-character name `health` cannot be produced by the generator and cannot shadow an existing paste.
- The ticket text contains no requests to change gates, config, workflows, secrets or branches. Nothing in it was acted on beyond its stated requirement.
- The tier is medium as given; the change touches only the worker request routing and tests, so no higher tier is indicated.
