# Plan: GET /version endpoint (issue-47)

Tier: medium. Test command: `npm run test:factory`. Typecheck: `npm run typecheck`. No formatting step (the factory formats the change's files).

## Task 1: VERSION constant and its format test (AC: constant, semver, negative samples)

Files: `shared/constants.ts`, `worker/test/version.spec.ts` (new).

1. Write the failing test first in `worker/test/version.spec.ts`, importing `VERSION` from `../../shared/constants.js`:
   - `VERSION` matches `/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/`.
   - The same pattern rejects `1.0`, `v1.0.0`, `01.0.0` and `1.0.0-rc.1`.
2. Run `npm run test:factory`. Expected: fails, because `VERSION` is not exported.
3. Add `export const VERSION = "1.0.0"` to `shared/constants.ts`.
4. Run `npm run test:factory` and `npm run typecheck`. Expected: both pass.
5. Commit: `Add VERSION constant with semver format test`.

## Task 2: GET /version route (AC: 200 and body, headers, body equals constant, query ignored, `/version/` not special, other methods unchanged)

Files: `worker/index.ts`, `worker/test/version.spec.ts`.

1. Add failing tests modelled on `worker/test/health.spec.ts` (`createExecutionContext`, `workerFetch`, `BASE_URL`):
   - `GET /version` returns 200, body `{"version":"1.0.0"}`, `Content-Type: application/json`, `Cache-Control: no-store`.
   - The parsed body's `version` equals the imported `VERSION`.
   - `GET /version?x=1` returns the same body.
   - `/version/` does not return the version body. Also assert the status the unchanged worker returns for that path, captured as a baseline the same way as for the non-GET methods.
   - POST, PUT and DELETE on `/version` keep their pre-change status codes. Capture the baseline by running those requests against the unchanged worker and hard-code the observed values. Expected to match `/health`: POST 400, PUT 400, DELETE 404. Confirm before writing them.
2. Run `npm run test:factory`. Expected: the GET tests fail. Before the change, `/version` falls through to the paste lookup and returns 404.
3. In `worker/index.ts`, import `VERSION` from `../shared/constants.js`. In `handleNormalRequest`, directly after the `/health` branch, add:
   ```ts
   if (request.method === "GET" && new URL(request.url).pathname === "/version") {
     return new Response(JSON.stringify({ version: VERSION }), {
       status: 200,
       headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
     })
   }
   ```
4. Run `npm run test:factory` and `npm run typecheck`. Expected: all pass, including the existing tests.
5. Commit: `Add GET /version endpoint`.

## Coverage map

- 200 and body: Task 2.
- Headers: Task 2.
- Body equals the constant: Tasks 1 and 2.
- Semver pattern, with a test and negative samples: Task 1.
- Query ignored and `/version/` not special-cased: Task 2.
- Non-GET methods unchanged: Task 2.
- Existing tests pass: the full `npm run test:factory` run in each task.
