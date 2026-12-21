# Add a POST /api/text-length endpoint (issue-92, #92, KAN-13)

## Problem

People who paste text cannot see how long it is before they save it, and the frontend has no cheap way to ask the server. The worker routes every other `POST` to the paste upload handler, so a request to `/api/text-length` today would create a paste.

## Goals

- Add `POST /api/text-length` to the worker. It takes JSON `{ "text": "<string>" }` and answers `200` with `{ "length": <number> }`.
- Reject bad input with clear errors: `400` for a body that is not JSON or has no string `text`, `413` for text longer than 10,000.
- Cover the three cases with worker tests that pass in `npm run test:factory`.

## Non-goals

- Any change to the frontend, sign-in or storage. The endpoint reads nothing and writes nothing.
- Changing the existing routes (`/health`, `/version`, `/ping`, `/limits`) or the paste upload behaviour.
- Making the 10,000 limit configurable.

## Design

Worker only (`worker/index.ts`, plus a small handler file such as `worker/handlers/handleTextLength.ts`).

- In `handleNormalRequest`, before the generic `POST` branch, match `request.method === "POST"` and pathname `/api/text-length` and call the new handler. Other methods on this path keep today's behaviour.
- The handler reads the body as text and parses it with `JSON.parse`. If parsing fails, or the result is not an object with a string `text`, it throws `WorkerError(400, ...)`, with a message that names the field, for example `request body must be JSON with a string field "text"`.
- If `text.length` is over 10,000 it throws `WorkerError(413, ...)`, for example `field "text" is too long: at most 10000 characters`. A text of exactly 10,000 is accepted.
- On success it returns `200` with `{"length": text.length}` and the existing `JSON_NO_STORE_HEADERS` (`application/json`, `no-store`).
- Errors use the existing `WorkerError` path, so they are plain text `Error <code>: <message>` with CORS headers, like every other worker error. The success response gets `Access-Control-Allow-Origin` from the existing wrapper.
- The limit is a named constant (`MAX_TEXT_LENGTH = 10000`) in the handler.
- Tests go in `worker/test/textLength.spec.ts`, using `workerFetch` like `ping.spec.ts`.

## Alternatives

- Compute the length in the frontend. It is trivial, but the ticket asks for a server endpoint and the frontend is out of scope.
- Return errors as JSON `{ "error": ... }`. This would be more machine-friendly, but it would differ from every other worker error; the ticket asks only for a clear message.
- Count Unicode code points or bytes instead of UTF-16 units. This is more exact for emoji, but the ticket says "the length of the text" and this is the simplest reading. See Assumptions.

## Acceptance criteria

1. `POST /api/text-length` with body `{"text":"hello"}` answers `200` with JSON `{"length":5}`.
2. A body that is not valid JSON answers `400` and the message names the field `text`.
3. A JSON body with no `text`, or with a non-string `text` (for example a number), answers `400` and the message names the field `text`.
4. A `text` of 10,001 characters answers `413` with a clear message; a `text` of exactly 10,000 characters answers `200` with `{"length":10000}`.
5. An empty string `text` answers `200` with `{"length":0}`.
6. `GET /health`, `/version`, `/ping` and `/limits` behave as before, and a `POST` to any other path still reaches the paste handler.
7. A JSON body whose `text` is `null` or an array answers `400`, like any non-string `text`.
8. Tests for AC1 to AC7 exist in `worker/test/` and pass in `npm run test:factory`.

## Risks and rollback

- The route is new and public, with no auth, like the other worker routes. It stores nothing and does O(n) work on the request body, so the risk is low. The body is parsed whole before the length check, so a very large body costs memory up to the Cloudflare request limit; the 413 check does not prevent that. Acceptable for this change.
- A path under `/api/` could clash with a paste named `api/text-length`. The route is matched only for `POST`, and existing pastes are read by `GET`, so reads are unaffected; creating a paste with that exact name through `POST` is no longer possible. Accepted.
- Tier: medium looks right; nothing here suggests a higher tier.
- Rollback: revert the change; no data or config is touched.

## Assumptions

- "Length" is the JavaScript string length (UTF-16 code units), so one emoji counts as 2. "Longer than 10,000" uses the same measure.
- Error responses are plain text in the worker's existing `Error <code>: <message>` format, not JSON.
- Other HTTP methods on `/api/text-length` are not specified and keep their current behaviour.
- Extra JSON fields in the body are ignored.
- Only the exact path `/api/text-length` is routed; `/api/text-length/` (trailing slash) falls through to the paste handler.

## Open questions

- Should the length count code points or bytes rather than UTF-16 units? Assumed UTF-16 units.
