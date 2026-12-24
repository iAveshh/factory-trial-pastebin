# Plan: GET /ping endpoint (issue-62)

Two tasks, test first. Test command: `npm run test:factory`.

## Task 1: Failing tests for /ping

Files: create `worker/test/ping.spec.ts`, modelled on `worker/test/version.spec.ts` (imports `expect, test` from vitest, `createExecutionContext` from `cloudflare:test`, `BASE_URL, workerFetch` from `./testUtils.js`).

Tests:
1. `GET /ping` returns status 200, body exactly `pong`, `Content-Type` `text/plain;charset=UTF-8` and `Cache-Control` `no-store`.
2. `GET /ping?x=1` returns status 200, body `pong` and the same two headers.
3. `GET /health` and `GET /version` are unchanged: `/health` is 200 JSON with `status: "ok"`; `/version` body is `{"version":"1.0.0"}`.
4. A static check that the `/ping` route sits directly after the `/version` route: read `worker/index.ts` with `node:fs` and assert that the index of `"/ping"` is greater than that of `"/version"` and that no other `pathname ===` route lies between them. If the Workers test pool cannot read the file, drop this test and cover the ordering in review.

Run: `npm run test:factory`. Expected: tests 1 and 2 fail (a GET to `/ping` falls through to the paste lookup and returns 404); the other tests and the existing suite pass.

Commit: `test: pin GET /ping behaviour`

## Task 2: Implement the route

File: `worker/index.ts`, in `handleNormalRequest`. Directly after the `/version` block (ends line 71) and before `if (request.method === "POST")`, add:

```ts
if (request.method === "GET" && new URL(request.url).pathname === "/ping") {
  return new Response("pong", {
    status: 200,
    headers: { "Content-Type": "text/plain;charset=UTF-8", "Cache-Control": "no-store" },
  })
}
```

No change to `/health`, `/version`, HEAD handling, config or dependencies.

Run: `npm run test:factory`, then `npm run check:factory`. Expected: all tests pass, including the new ones, and the check passes.

Commit: `feat: add GET /ping returning pong`

## Acceptance criteria mapping

- 200 and body `pong`: tasks 1 (test 1) and 2.
- Headers: tasks 1 (tests 1, 2) and 2.
- Query string ignored: tasks 1 (test 2) and 2.
- Route directly after `/version`: task 1 (test 4) and task 2.
- `/health`, `/version` unchanged and existing tests pass: task 1 (test 3) and the full run in task 2.
- New test covers the endpoint: task 1.

## Notes

The factory formats the changed files, so there is no formatting step. Rollback is a revert of the commit.
