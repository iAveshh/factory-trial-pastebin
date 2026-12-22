# Plan: POST /api/line-count (issue-121)

Test command: `npm run test:factory`. Check command: `npm run check:factory`. No formatting step (the factory formats). Tests read no service variables; the storage check uses the R2 binding from `cloudflare:test`.

## Task 1: Tests first for the counting rules and routing

Files: create `worker/test/lineCount.spec.ts` (style of `worker/test/health.spec.ts`, using `workerFetch`, `BASE_URL`, `createExecutionContext`).

1. Write failing tests:
   - `a\nb` gives 200 and `{"lines":2}`; `a\nb\n` gives 2; empty body gives 0; `a\r\nb\r\n` gives 2; `\n` alone gives 1; multi-byte text (`é\n日本\n`) gives 2.
   - Headers: `Content-Type: application/json`, `Cache-Control: no-store`, `Access-Control-Allow-Origin: *`.
   - Exactly 1048576 bytes of `a` gives 200 with `{"lines":1}`.
   - 1048577 bytes gives 413 with a body starting `Error 413:`, both with a `Content-Length` header and sent as a `ReadableStream` body (no `Content-Length`).
   - `GET /api/line-count` does not return a body matching `{"lines"`.
   - Nothing stored: list the R2 bucket (`env` from `cloudflare:test`) before and after a POST, same keys; spy on `console.log/info/warn/error/debug` and expect no calls.
2. Run `npm run test:factory`. Expected: the new tests fail (route not present, POST goes to the paste writer); existing tests pass.
3. Also add: a 413 response carries `Access-Control-Allow-Origin: *`; `POST /api/line-count?x=1` counts like the plain path; `PUT /api/line-count` is not answered with a line count.
4. Do not commit yet: the tree would be red. Task 2 commits tests and handler together.

## Task 2: Handler and route

Files: create `worker/handlers/handleLineCount.ts`; edit `worker/index.ts`.

1. `handleLineCount(request): Promise<Response>`:
   - If `Content-Length` parses to a number over 1048576, throw `new WorkerError(413, "body too large (limit 1048576 bytes)")`.
   - Read `request.body` with a reader loop (no body means 0 lines). Per chunk: total += length; throw the same `WorkerError(413, ...)` (and cancel the reader) once total exceeds 1048576. Count bytes equal to 0x0A, remember the last byte seen.
   - lines = newlines + (total > 0 and last byte is not 0x0A ? 1 : 0).
   - Return `new Response(JSON.stringify({ lines }), { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } })`. No R2/env use, no `console`.
2. In `worker/index.ts` `handleNormalRequest`, before the generic `POST` branch: `if (request.method === "POST" && new URL(request.url).pathname === "/api/line-count") return await handleLineCount(request)`. Import the handler. Other methods unchanged (GET falls through to the read handler).
3. Run `npm run test:factory`. Expected: all tests pass, including the existing worker tests.
4. Run `npm run check:factory`. Expected: passes.
5. Commit tests and handler together. Commit message: `Add POST /api/line-count endpoint`.
6. Header constant: move `JSON_NO_STORE_HEADERS` from `worker/index.ts` into `worker/common.ts` (exported) and import it in both places, instead of duplicating it.

## Acceptance criteria map

- 1-4: Task 1 counting tests, Task 2 handler.
- 5: size tests (exact limit, over limit with and without `Content-Length`).
- 6: GET test.
- 7: storage and console test.
- 8: Task 2 steps 3 and 4.

No `stack.buildCommand` is given beyond `npm run check:factory`, which is run in Task 2.
