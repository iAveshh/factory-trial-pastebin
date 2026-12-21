# Plan: POST /api/truncate (issue-104)

Tier: medium. Tests run with `npm run test:factory`; no other project command is used.

Design note: `JSON_NO_STORE_HEADERS` lives in `worker/index.ts` and is not exported. To avoid a circular import, `handleTruncate(request)` returns the truncated string and `index.ts` builds the `Response` with `JSON_NO_STORE_HEADERS`.

## Task 1: Tests first (criteria 1-9)

Files: create `worker/test/truncate.spec.ts`, modeled on `worker/test/ping.spec.ts` (`workerFetch`, `createExecutionContext`, `BASE_URL`). A helper `post(body: string)` sends `POST ${BASE_URL}/api/truncate` with `Content-Type: application/json`.

Tests:
1. `{text:"hello world",max:5}` gives 200, body `{"text":"hello"}`, `Content-Type: application/json`, `Cache-Control: no-store` (AC1).
2. Body `not json` gives 400, message contains "body must be JSON" (AC2). A JSON non-object body (`[]`, `null`, `"x"`) also gives 400.
3. Missing `text`, or `text: 5`, gives 400 with message containing `text` (AC3).
4. Missing `max`, `max: "5"`, and `max: null` give 400 with message containing `max` (AC4). A JSON body cannot hold NaN or Infinity, so the non-finite check is exercised only through code review.
5. `text` of 10,001 chars gives 413 and a message containing "too long"; exactly 10,000 chars with `max: 20000` gives 200 (AC5).
6. `{text:"hi",max:10}` returns `hi` unchanged (AC6).
7. `max: -1` gives 400 naming `max`; `max: 0` gives 200 `{"text":""}`; `max: 2.9` on "hello" gives `he` (AC7).
8. `{text:"a😀b",max:2}` gives `a😀`; `{text:"😀😀",max:1}` gives `😀` (AC8).
9. Ordering: bad `max` with a 10,001-char `text` gives 400, not 413. A 10,001-char emoji text (code-point count) gives 413.

Command: `npm run test:factory`. Expected: the new tests fail (the POST currently creates a paste), the existing tests pass. This red run is a local check only. Do not commit yet: Tasks 1 to 3 land as one green commit so the tree is never red.

## Task 2: Handler

File: create `worker/handlers/handleTruncate.ts`.

- `const MAX_TEXT_CHARACTERS = 10000`.
- `export async function handleTruncate(request: Request): Promise<string>`:
  1. `let body: unknown; try { body = await request.json() } catch { throw new WorkerError(400, "body must be JSON") }`.
  2. If `body` is not a non-null, non-array object, throw `WorkerError(400, "body must be a JSON object")`.
  3. If `typeof text !== "string"`, throw `WorkerError(400, "text must be a string")`.
  4. If `typeof max !== "number" || !Number.isFinite(max)`, throw `WorkerError(400, "max must be a finite number")`.
  5. If `max < 0`, throw `WorkerError(400, "max must not be negative")`.
  6. `const chars = Array.from(text)`. If `chars.length > MAX_TEXT_CHARACTERS`, throw `WorkerError(413, "text is too long: at most 10000 characters")`.
  7. Return `chars.slice(0, Math.floor(max)).join("")`. This returns the text unchanged when it is no longer than `max`.
- Import `WorkerError` from `../common.js`.

Command: `npm run test:factory`. Expected: the handler is not wired yet, so the Task 1 tests still fail. Check the types with `npm run check:factory` (expected: pass). No commit yet.

## Task 3: Route

File: edit `worker/index.ts`.

- Import `handleTruncate`.
- In `handleNormalRequest`, before the `request.method === "POST"` branch, add:
  `if (request.method === "POST" && new URL(request.url).pathname === "/api/truncate") { const text = await handleTruncate(request); return new Response(JSON.stringify({ text }), { status: 200, headers: JSON_NO_STORE_HEADERS }) }`.
- Errors are thrown as `WorkerError`, so the existing wrapper adds `Error <code>: <message>` and the CORS headers. Other methods on this path are unchanged.

Command: `npm run test:factory`. Expected: all new and existing tests pass. Then `npm run check:factory`. Expected: pass.
Single commit for Tasks 1 to 3 (tree green): "feat: add POST /api/truncate".

## Acceptance criteria map

- AC1: test 1. AC6: test 6. AC7: test 7. AC8: test 8 (each implemented by the Task 2 handler and wired by Task 3).
- AC2, AC3, AC4: tests 2 to 4 and handler steps 1 to 4.
- AC5: test 5, plus the ordering and code-point tests (9), and handler step 6.
- AC9: Task 3 final run.

## Not verified / out of scope

Frontend, storage and sign-in are untouched. The only behaviour change outside the route is that a client that POSTed a paste to `/api/truncate` no longer creates one, as the spec notes.
