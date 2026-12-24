# Plan: Add a health check endpoint

Change id: issue-9
Tier: medium
Spec: factory-evidence/issue-9/spec.md (approved)

## Design summary

- Add a GET-only branch for the exact pathname `/health` in `handleNormalRequest` in `worker/index.ts`. It is the first branch, so it returns before `handleGet` and before any storage access.
- The branch returns `new Response('{"status":"ok"}', { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } })`.
- The global CORS header logic in `handleRequest` still wraps the response, as for other 200 responses. Non-GET methods and every other path fall through to the existing code unchanged.
- The path is matched with `new URL(request.url).pathname === "/health"`, so a query string on `/health` is ignored. `/health/` and `/healthz` do not match.
- Spec open question on `HEAD /health`: left as current behaviour (only GET is intercepted).

Spec ambiguity to raise on the PR: acceptance criterion 4 lists `/health?x=1` among paths "not special-cased", but the same criterion says a query string on `/health` is ignored, and the match is on the exact pathname. This plan follows the pathname rule, so `/health?x=1` returns the health answer. A PR comment asks the human to confirm.

Formatting note: AGENTS.md asks for `pnpm fmt`, which is not in the allowed command list for this run. Code is written in the existing file's style (double quotes, no semicolons, trailing commas, 2-space indent). Formatting is not verified by this run; the PR comment says so.

## Task 1: GET /health answers 200 without storage

Files:
- Create: `worker/test/health.spec.ts`
- Modify: `worker/index.ts`

Steps:

1. Write the failing test `worker/test/health.spec.ts`. It uses `createExecutionContext` from `cloudflare:test` and `workerFetch` from `./testUtils.js`, like `head.spec.ts`. Cases:
   - `GET ${BASE_URL}/health` returns status 200.
   - The body text, read with `.text()`, equals exactly `{"status":"ok"}`.
   - `response.headers.get("Cache-Control")` equals `no-store`.
   - `response.headers.get("Content-Type")` equals `application/json`.
   - `GET ${BASE_URL}/health?x=1` returns status 200 with the same body (query ignored).
   - `GET ${BASE_URL}/health/` and `GET ${BASE_URL}/healthz` do not return the health body.
   - `POST`, `PUT` and `DELETE` to `${BASE_URL}/health` return the same status code as before this change (criterion 6). Each call passes `workerFetch(ctx, new Request(url, { method }))`.
   - Does not require any storage binding: the test uses the existing test env, with no new bindings.
1b. Capture the pre-change baseline. Before implementing, run the test file once with the non-GET assertions printing the actual status for `POST`, `PUT` and `DELETE` on `/health`. Hard-code those observed status codes in the test as the expected values. This makes criterion 6 a real before/after comparison instead of "not the health body".
2. Run `npm run test:factory`. Expected: the new `GET /health` assertions fail, because `/health` currently reaches `handleGet`. Other tests stay green.
3. Implement in `worker/index.ts`. In `handleNormalRequest`, before the POST branch, add:
   ```ts
   if (request.method === "GET" && new URL(request.url).pathname === "/health") {
     return new Response('{"status":"ok"}', {
       status: 200,
       headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
     })
   }
   ```
4. Run `npm run test:factory`. Expected: all tests pass, including the new file.
5. Run `npm run typecheck`. Expected: no errors.
6. Commit: `feat: add GET /health liveness endpoint`, with the test and the implementation in one commit so the tree stays green.

Covers acceptance criteria 1, 2, 3, 4, 5 (by code reading: the branch is before `handleGet` and storage), 6 and 7.

## Task 2: Verify the whole change

1. Run `npm run test:factory`. Expected: all tests pass.
2. Run `npm run typecheck`. Expected: no errors.
3. Review the diff by reading it. Confirm: only `handleNormalRequest` changed, `handleRequest` CORS logic is untouched, and no file outside `worker/index.ts` and `worker/test/health.spec.ts` changed.
4. Record the results in the verify stage evidence. No commit in this task.

Covers acceptance criterion 8 as far as the allowed commands allow. The `pnpm fmt` check is not run here; see the formatting note above.

## Acceptance criteria map

| Criterion | Task |
|---|---|
| 1 status 200 | Task 1 |
| 2 body exactly `{"status":"ok"}` | Task 1 |
| 3 `Cache-Control: no-store` | Task 1 |
| 4 exact pathname match | Task 1 |
| 5 returns before storage | Task 1 |
| 6 non-GET unchanged | Task 1 |
| 7 vitest test in `worker/test/` | Task 1 |
| 8 fmt, tests, typecheck | Task 2 |

## Out of scope

- No readiness or dependency checks, no version or build info.
- No change to other routes, CORS behaviour, the workflow, `.claude/**`, `.factory/**` or `factory.yaml`.
