# Plan: POST /api/word-count (issue-102)

Tier: medium. Test command: `npm run test:factory`. No formatting step (the factory formats). No production code outside `worker/`.

## Task 1: Tests first, then the handler and route (covers criteria 1-8)

Files:
- Create `worker/test/wordCount.spec.ts`
- Create `worker/handlers/handleWordCount.ts`
- Edit `worker/index.ts`

Steps:
1. Write `worker/test/wordCount.spec.ts` in the style of `ping.spec.ts` (`createExecutionContext`, `BASE_URL`, `workerFetch` from `./testUtils.js`). A helper posts a raw string body to `${BASE_URL}/api/word-count`. Tests:
   - `{"text":"hello big world"}` gives 200, JSON `{words:3}`, `Content-Type` `application/json`, `Cache-Control` `no-store` (AC1).
   - Mixed whitespace `"  a\t\tb\n\n c  "` gives `{words:3}`; leading and trailing whitespace ignored (AC2).
   - `""` and `"  \n\t "` give 200 `{words:0}` (AC3).
   - Invalid JSON (`not json`) gives 400, message contains `"text"` (AC4).
   - Bodies `null`, `[]`, `{}`, `{"text":5}`, `{"text":null}`, `{"text":[]}`, `{"text":{}}` each give 400, message contains `"text"` (AC5).
   - `text` of 10,000 `"a"` characters gives 200 `{words:1}`; 10,001 gives 413 with message containing `too long` (AC6).
   - A text of 5,001 emoji (2 UTF-16 units each, 10,002 units) gives 413, documenting the UTF-16 limit.
   - `/health`, `/version`, `/ping`, `/limits` still answer 200 and a normal `POST /` paste still behaves as before (existing specs cover the paste; add a `/ping` and `/health` smoke check) (AC8).
2. Run `npm run test:factory`. Expected: the new tests fail (the route falls through to the paste handler).
3. Create `worker/handlers/handleWordCount.ts` exporting `handleWordCount(request: Request): Promise<Response>`:
   - `await request.text()`, then `JSON.parse` in try/catch; on failure throw `WorkerError(400, 'request body must be JSON with a string field "text"')`.
   - If the value is null, not an object, an array, or `typeof text !== "string"`, throw `WorkerError(400, 'field "text" must be a string')`.
   - If `text.length > 10000`, throw `WorkerError(413, 'field "text" is too long: at most 10000 characters')`.
   - `words = text.split(/\s+/).filter(Boolean).length`.
   - Return `new Response(JSON.stringify({ words }), { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } })`.
   - Import `WorkerError` from `../common.js`.
4. Edit `worker/index.ts`: import `handleWordCount`, and add before the `if (request.method === "POST")` fallthrough: `if (request.method === "POST" && new URL(request.url).pathname === "/api/word-count") { return await handleWordCount(request) }`.
5. Run `npm run test:factory`. Expected: all tests pass, including the existing ones.
6. Optionally run `npm run check:factory` and fix reported issues.
7. Commit: `Add POST /api/word-count endpoint (issue-102)`.

## Acceptance criteria mapping

- AC1-AC6: the tests and handler of Task 1.
- AC7: `wordCount.spec.ts` covers 200, 400 and 413 and runs in `npm run test:factory`.
- AC8: the route is a narrow exact-path branch; the smoke tests and the existing specs prove the other routes are unchanged.
