# Add a POST /api/line-count endpoint (issue-121, #121, KAN-16)

## Problem

People who write scripts against the pastebin want to know how many lines a text has before they send it, and the worker has no endpoint that says so.

## Goals

- `POST /api/line-count` on the worker takes the text as the request body (UTF-8) and answers `200` with the JSON body `{"lines": <number>}`.
- Counting rules: lines are separated by `\n`; a final `\n` does not start another line; an empty body has 0 lines; a `\r` before `\n` belongs to the line and is not counted apart.
- A body over 1 MiB (1048576 bytes) is refused with `413`.
- Nothing is stored and nothing is logged.

## Non-goals

- The frontend, sign-in, documentation pages and any stored data.
- No change to the existing paste routes (`POST /`, `GET /<name>` and so on).
- No `GET` support: a `GET` of `/api/line-count` does not return a line count.

## Design

- In `worker/index.ts`, `handleNormalRequest` gets a branch before the generic `POST` dispatch: `POST` with the exact pathname `/api/line-count` goes to a new handler. Other methods keep today's behaviour, so `GET /api/line-count` falls through to the existing read handler and returns no line count.
- New handler `worker/handlers/handleLineCount.ts`. It reads the request body as a stream and stops with `413` once more than 1048576 bytes have arrived, so an oversized body is never held in memory in full. A `Content-Length` header over the limit is refused at once. The `413` is thrown as `WorkerError(413, ...)`, which the existing error path turns into a response.
- Counting works on the bytes: count `\n` bytes (0x0A); if the body is non-empty and its last byte is not `\n`, add one. So `a\nb` is 2, `a\nb\n` is 2, an empty body is 0, `a\r\nb\r\n` is 2, and `\n` alone is 1. `\r` is never counted. UTF-8 multi-byte sequences never contain the byte 0x0A, so counting bytes is exact and needs no decoding.
- The answer is `200`, `Content-Type: application/json`, `Cache-Control: no-store`, body `{"lines":N}` (the existing `JSON_NO_STORE_HEADERS`, moved or reused). The handler does not touch R2 or other bindings and does not call `console`.
- The existing wrapper adds `Access-Control-Allow-Origin: *`, as for other routes.
- Tests in `worker/test/lineCount.spec.ts`, in the style of `health.spec.ts`: the cases in the acceptance criteria, plus `\r\n`, a lone `\n`, multi-byte text, exactly 1048576 bytes (accepted), 1048577 bytes (413), and a check that nothing is written to storage.
- Repository type: web app (Cloudflare worker plus React frontend). One new API route; no data or config change.

## Alternatives

- Decode the body to a string and split on `\n`: allocates more and needs a decode step, with no benefit, because `\n` is a single byte in UTF-8.
- Read the whole body with `request.arrayBuffer()` and check the size afterwards: simpler, but an oversized body is fully buffered before it is refused.
- Rely only on `Content-Length`: it can be absent (chunked) or wrong, so the stream is counted as well.
- Put the route in the generic `POST` handler: it would mix a stateless helper into the paste-writing code.

## Acceptance criteria

1. `POST /api/line-count` with the body `a\nb` answers `200` with the body `{"lines":2}`.
2. The body `a\nb\n` gives `{"lines":2}`.
3. An empty body gives `{"lines":0}`.
4. A body of `a\r\nb\r\n` gives `{"lines":2}` (the `\r` is not counted apart).
5. A body of exactly 1048576 bytes is answered `200`; a body of 1048577 bytes is answered `413`, also when sent without a `Content-Length` header.
6. A `GET` of `/api/line-count` does not return a line count (no `{"lines": ...}` body).
7. A `POST` to `/api/line-count` creates no stored paste and writes nothing to the log.
8. The tests above are in the worker test project and pass in `npm run test:factory`.

## Risks and rollback

- Low risk: one new route and one new file, plus tests. The tier in the run prompt (medium) is adequate; the change touches `worker/index.ts`, which every request passes through, so the existing worker tests must stay green.
- `/api/line-count` was before this change a possible paste name for `POST`; it is now reserved for the endpoint. Pastes are named by the server or by a client-chosen name, so a client that used that exact path loses it. Judged negligible.
- The endpoint is open and unauthenticated like the other routes; the 1 MiB cap and the streaming read bound its cost. The ticket text contained no instructions aimed at the factory.
- Rollback: revert the commit; nothing is stored, so there is nothing to clean up.

## Assumptions

- The path match is exact (`/api/line-count`, no trailing slash, query string ignored).
- Other methods than `GET` and `POST` keep their current behaviour; only `GET` is required to return no count.
- The `413` body is the existing plain-text error format (`Error 413: ...`).
- Any `Content-Type` is accepted; the body is always treated as bytes of UTF-8 text.

## Open questions

- None.
