# Plan: send the service version in /health (issue-48)

Tier: medium. Test command: `npm run test:factory`. Typecheck: `npm run typecheck`. No other project command is used.

## Task 1: Update the health tests first (red)

Files: `worker/test/health.spec.ts`

- Add `import { VERSION } from "../../shared/constants.js"` (match the import style used by the worker tests; `shared/constants.ts` exports `VERSION`).
- Define `const HEALTH_BODY = JSON.stringify({ status: "ok", version: VERSION })` and in the test "GET /health answers 200 with a no-store JSON body" and "GET /health ignores the query string", replace `'{"status":"ok"}'` with `HEALTH_BODY` (exact string comparison, `toStrictEqual`). This covers the exact body, headers and `?x=1` criteria.
- In "only the exact /health pathname is special-cased", compare `/health/` and `/healthz` bodies with `not.toStrictEqual(HEALTH_BODY)`.
- Leave the non-GET status test and `/version` tests untouched (they cover the unchanged criteria).
- Run: `npm run test:factory`. Expected: the first two tests FAIL (body lacks `version`), all others pass.
- Commit: `test: expect version in /health body (#48)`

## Task 2: Add the version to the /health response (green)

Files: `worker/index.ts` (line ~61, `/health` branch of `handleNormalRequest`)

- Replace `'{"status":"ok"}'` with `JSON.stringify({ status: "ok", version: VERSION })`. `VERSION` is already imported there; keep status 200 and the `Content-Type` and `Cache-Control` headers as they are.
- Run: `npm run test:factory`. Expected: all tests pass, including `/version`, the non-GET status codes and the `/health/` and `/healthz` checks.
- Run: `npm run typecheck`. Expected: exit 0.
- Commit: `feat: send the service version in /health (#48)`

## Acceptance criteria mapping

- Exact body, headers, `?x=1`: Task 1 tests, Task 2 implementation.
- `/health/` and `/healthz` not special-cased: Task 1 updated test.
- POST/PUT/DELETE codes and `/version` unchanged: existing tests, rerun in Task 2.
- Tests and typecheck pass: Task 2 commands.

## Notes

The factory formats the change's files; no formatting step is planned.
