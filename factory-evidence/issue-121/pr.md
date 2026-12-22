# feat: add post /api/line-count endpoint

## Why

People who script against the pastebin want to know how many lines a text has before sending it, and no endpoint said so.

## What changed

A new `POST /api/line-count` route on the worker. The body is read as a stream with a 1 MiB cap (413 above it, also without a Content-Length header). Lines are counted from `\n` bytes: a final `\n` adds no line, an empty body is 0 and `\r` is not counted apart. It answers `200` with `{"lines":N}` as JSON with `Cache-Control: no-store`. Nothing is stored or logged. Other methods keep their behaviour, so `GET` returns no count. The shared `JSON_NO_STORE_HEADERS` constant moved to `worker/common.ts`. New files: `worker/handlers/handleLineCount.ts` and `worker/test/lineCount.spec.ts`.

## How verified

`npm run test:factory && npm run check:factory` exited 0 (recorded in the test evidence). Review and security review found nothing open. Not verified: behaviour on a deployed worker.

- AC1: worker/test/lineCount.spec.ts, "counts lines" (`a\nb`) - passed
- AC2: worker/test/lineCount.spec.ts, "counts lines" (`a\nb\n`) - passed
- AC3: worker/test/lineCount.spec.ts, "counts lines" (empty body) - passed
- AC4: worker/test/lineCount.spec.ts, "counts lines" (`a\r\nb\r\n`) - passed
- AC5: worker/test/lineCount.spec.ts, "accepts exactly the size limit", "rejects a body over the limit with Content-Length" and "rejects a streamed body over the limit" - passed
- AC6: worker/test/lineCount.spec.ts, "GET is not answered with a line count" - passed
- AC7: worker/test/lineCount.spec.ts, "stores and logs nothing" - passed
- AC8: the worker tests above run in `npm run test:factory` - passed

## Risk and rollback

Low: one new route and tests. The exact path `/api/line-count` is now reserved for the endpoint, so it can no longer be a paste name for `POST`. The route is open like the other routes, and the size cap bounds its cost. Roll back by reverting the commit; nothing is stored.

## Out of scope

The frontend, sign-in, documentation pages and any stored data. No change to the existing paste routes.

## Project template

### What changed

A new `POST /api/line-count` route that answers with the number of lines in the body.

### How to test

Run `npm run test:factory`.

- [x] The tests cover the change
