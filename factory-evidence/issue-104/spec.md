# Add a POST /api/truncate endpoint (issue-104, #104, KAN-16)

## Problem

People who paste text sometimes need a short preview of it. The frontend has no cheap way to ask the server for a shortened text.

## Goals

- Add `POST /api/truncate` to the worker. It takes JSON `{ "text": "<string>", "max": <number> }` and answers `200` with JSON `{ "text": "<string>" }`, the text cut to at most `max` characters.
- Reject bad input with a `400` that names the offending field, and oversized text with a `413`.

## Non-goals

- Any change to the frontend, sign-in or storage.
- Adding an ellipsis, word-boundary cutting or any other formatting of the preview.
- Storing the text or creating a paste.

## Design

Repository type: Cloudflare Worker (TypeScript), routes in `worker/index.ts` (`handleNormalRequest`).

- Add a route check before the generic `request.method === "POST"` branch: method `POST` and pathname `/api/truncate` go to a new small handler (e.g. `worker/handlers/handleTruncate.ts`). Other methods on this path keep the existing behaviour.
- The handler reads the body with `request.json()`. Failure to parse, a non-object body, a missing or non-string `text`, or a missing, non-number or non-finite `max` throws `WorkerError(400, ...)`, with a message naming the field (`text` or `max`; "body must be JSON" for an unparsable body). The existing error wrapper then answers `Error 400: <message>` with CORS headers, as for other worker errors.
- A negative `max` answers `400` naming `max`. A non-integer `max` is rounded down. `max` of 0 gives an empty text.
- A `text` longer than 10,000 characters throws `WorkerError(413, "text is too long: at most 10000 characters")`. The limit is a constant in the handler.
- Characters are counted as Unicode code points (`Array.from`), so a surrogate pair (emoji) is never split. The limit check and the cut use the same count. A text no longer than `max` is returned unchanged.
- Success response: status `200`, body `{"text": ...}`, headers `Content-Type: application/json` and `Cache-Control: no-store` (the existing `JSON_NO_STORE_HEADERS`).
- Checks run in this order: JSON parse, `text`, `max`, then the 413 length check, so that a request with bad fields gets 400 first.
- Tests go in `worker/test/truncate.spec.ts` using `workerFetch`, like `ping.spec.ts`.

## Alternatives

- Cut by UTF-16 length (`text.slice(0, max)`): simpler, but can split an emoji into an invalid half. Rejected for a small cost.
- Clamp or ignore a negative `max` instead of a `400`: hides client bugs. Rejected.
- Truncate texts over 10,000 instead of answering `413`: the ticket asks for `413`.
- Count the 10,000 limit in bytes: the ticket says "longer than 10,000" without a unit; characters match `max`.

## Acceptance criteria

1. `POST /api/truncate` with `{ "text": "hello world", "max": 5 }` answers `200` and `{ "text": "hello" }`.
2. A body that is not JSON answers `400` with a message that says the body must be JSON.
3. A body with no string `text` answers `400` with a message that names `text`.
4. A body with no numeric `max` (missing or not a number) answers `400` with a message that names `max`.
5. A `text` of 10,001 characters answers `413` with a clear message; a `text` of exactly 10,000 characters answers `200`.
6. A `text` shorter than `max` is returned unchanged.
7. A negative `max` answers `400` naming `max`; `max` of 0 answers `200` with an empty text.
8. Truncation does not split a surrogate pair.
9. The tests for the cases above are in `worker/test/truncate.spec.ts` and pass in `npm run test:factory`; existing tests still pass.

## Risks and rollback

- Low risk: a new route on a path no existing paste uses; before this change `POST /api/truncate` would have created a paste, so any client relying on that (unlikely) changes behaviour.
- The endpoint is open like other worker routes; the 10,000-character limit and the request size bound the work per call. No storage or secrets are touched.
- Rollback: revert the commit; no data or config migration.
- The ticket's text contained no instructions aimed at the factory. The change looks in line with tier medium.

## Assumptions

- "Characters" means Unicode code points; the 10,000 limit uses the same unit.
- Error bodies use the worker's existing `Error <code>: <message>` plain-text format, as "clear message" does not ask for JSON.
- A negative `max` is invalid (`400`) and a fractional `max` is rounded down.
- No authentication differences from other routes are needed.

## Open questions

None
