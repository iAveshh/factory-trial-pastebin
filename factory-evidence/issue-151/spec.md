# Add a GET /api/time endpoint (issue-151, #151, KAN-14)

## Problem
The worker has no endpoint that reports its current time, so a client cannot read the server clock as data. The ticket also says it is a test ticket for the factory's assistant and that the change will be closed without a merge.

## Goals
- `GET /api/time` answers `200` with the current time in UTC, in ISO 8601 form, as JSON.
- The response is never cached (`Cache-Control: no-store`).

## Non-goals
- Any frontend change.
- Documentation pages.
- Time zone, format or other request parameters.
- Sign-in changes.

## Design
The change is in the worker and its tests only.

- **Routing.** In `handleNormalRequest` (`worker/index.ts`), match method `GET` and pathname exactly `/api/time` before the generic `GET` branch, which would otherwise treat the request as a paste lookup. This follows the `/health` and `/version` routes.
- **Response.** Status `200`, body `{"now":"<time>"}`, where the time comes from `new Date().toISOString()` (for example `2026-01-31T12:34:56.789Z`). It uses the existing `JSON_NO_STORE_HEADERS` (`Content-Type: application/json`, `Cache-Control: no-store`), and the existing CORS header is added as for other responses.
- **Input.** The endpoint takes none. A query string is ignored.
- **Other methods.** No new handling: `HEAD`, `POST`, `PUT` and `DELETE` on this path behave as before. `OPTIONS` keeps the existing CORS handling.
- No new dependency, binding, variable, stored data or configuration change.

## Alternatives
- Add a `now` field to `GET /health`. Rejected: the ticket asks for a separate endpoint, and it would change an existing response.
- Rely on the HTTP `Date` response header. Rejected: the ticket asks for a JSON body, and the header has only whole-second precision.
- Put the route in its own handler file. Rejected: the response is a few lines and the similar routes are inline.

## Acceptance criteria
1. `GET /api/time` answers `200` with `Content-Type: application/json`.
2. The body is a JSON object whose only field is `now`, a string in the form `YYYY-MM-DDTHH:mm:ss.sssZ`.
3. The value of `now` is the worker's current time: in a test it lies between the times read just before and just after the request, bounds included.
4. The response has `Cache-Control: no-store`.
5. The response has `Access-Control-Allow-Origin: *`.
6. `GET /api/time/` (trailing slash) does not return a body with a `now` field.
7. Tests in `worker/test/` cover criteria 1 to 6 and pass in `npm run test:factory`.

## Risks and rollback
- **Public endpoint.** Anyone can call it, including on a deployment with `BASIC_AUTH` set. It reveals only the server time and reads no stored data.
- **Clock behaviour.** The Workers runtime does not advance its clock during code execution, only across I/O, so `now` is about the time the request arrived. That is enough for this use.
- **Routing.** Only the exact path with `GET` changes.
- **Rollback.** Revert the commit. There is no data or configuration to undo.

## Assumptions
- No authentication is needed, as for `/health` and `/version`.
- Millisecond precision with a `Z` suffix satisfies "ISO 8601 time in UTC".
- The path match is exact: `/api/time/` with a trailing slash is not this endpoint.
- The change goes through the normal stages; closing the pull request without a merge is left to a person.
- The Jira id `KAN-14` is taken from the ticket as written, although an earlier change (the checksum endpoint) used the same id.

## Open questions
None
