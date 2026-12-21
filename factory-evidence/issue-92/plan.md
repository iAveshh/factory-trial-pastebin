# Plan: POST /api/text-length (issue-92)

Tier: medium. Test command: `npm run test:factory` (the only project command used). The factory formats files; no formatting step.

## Task 1: Tests first (AC1 to AC7)

Files: create `worker/test/textLength.spec.ts`, using `createExecutionContext`, `BASE_URL`, `workerFetch` as in `worker/test/ping.spec.ts`. A helper `post(body: string)` sends `POST ${BASE_URL}/api/text-length` with that raw body.

Tests:
1. `{"text":"hello"}` gives 200, body `{"length":5}`, `Content-Type` `application/json`, `Cache-Control` `no-store`, and `Access-Control-Allow-Origin` `*` (AC1).
2. Body `not json` gives 400 and the body text contains `text` (AC2).
3. Bodies `{}`, `{"text":5}`, `{"text":null}`, `{"text":["a"]}`, and `null`, `[]` give 400 and the message contains `text` (AC3, AC7).
4. `"a".repeat(10001)` gives 413 with a message containing `text` and `10000`; `"a".repeat(10000)` gives 200 `{"length":10000}` (AC4).
5. `{"text":""}` gives 200 `{"length":0}` (AC5).
6. `GET /ping` is still `pong`, `GET /health` and `/version` still 200, `GET /limits` is still 200 with `maxExpirationSeconds`. `POST /other-path` is not routed to the new handler (it still creates a paste: a success status and a body that is not `{"length":...}`), and `GET /api/text-length` is not routed to the new handler (AC6).
7. Extra fields are ignored: `{"text":"ab","x":1}` gives `{"length":2}`.

Run `npm run test:factory`. Expected: the new tests fail (POST creates a paste instead), the rest pass.
Commit: `test: cover POST /api/text-length`.

## Task 2: Handler and route

Files:
- Create `worker/handlers/handleTextLength.ts`. It exports `MAX_TEXT_LENGTH = 10000` and `handleTextLength(request: Request): Promise<Response>`. It reads `await request.text()` and runs `JSON.parse` in a try/catch. It checks that the parsed value is a non-null, non-array object whose `text` is a string. Otherwise it throws `new WorkerError(400, 'request body must be JSON with a string field "text"')`. If `text.length > MAX_TEXT_LENGTH` it throws `new WorkerError(413, 'field "text" is too long: at most 10000 characters')`. On success it returns `new Response(JSON.stringify({ length: text.length }), { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } })`. The handler defines its own headers, because `JSON_NO_STORE_HEADERS` is not exported from `index.ts`. `WorkerError` is imported from `../common.js`.
- Edit `worker/index.ts`. Import the handler, and before the generic `if (request.method === "POST")` branch add a check for `request.method === "POST"` and pathname exactly `/api/text-length`, which returns `await handleTextLength(request)`.

Run `npm run test:factory`. Expected: all tests pass, including the existing suites.
Commit: `feat: add POST /api/text-length endpoint`.

## Task 3: Final check

Run `npm run check:factory`. Expected: success. Fix any type or lint complaint in the new files only.
Commit only if something changed: `fix: satisfy checks for text-length`.

## Acceptance criteria map

- AC1: task 1 test 1, task 2.
- AC2: test 2.
- AC3 and AC7: test 3.
- AC4: test 4.
- AC5: test 5.
- AC6: test 6.
- AC8: all of task 1, passing after task 2.

## Not verified

The open question on code points versus UTF-16 units is assumed UTF-16 per the spec, and is not tested for emoji.
