# Plan: Never cache a failed sign-in (issue-58)

Tier: medium. Spec: `factory-evidence/issue-58/spec.md` (approved). Commands used: `npm run test:factory`, `npm run check:factory`. The factory formats the files; the plan has no formatting step.

## Task 1: Tests first for the two 401 paths of `verifyAuth`

Files: `worker/test/basicAuth.spec.ts` (edit, add tests inside the existing `describe("basic auth")`, which already sets `env.BASIC_AUTH` with hashed passwords for `user1` and `user2`, and imports `workerFetch`, `BASE_URL`, `encodeBasicAuth`). Add `verifyAuth` to the import from `../pages/auth.js`.

1. Add test "verifyAuth: missing header returns 401 with no-store": call `verifyAuth(new Request(BASE_URL), env)`. Expect status 401, `Cache-Control` equal to `no-store`, body `HTTP basic auth is required`, and `WWW-Authenticate` equal to `Basic [REDACTED]"UTF-8"`.
2. Add test "verifyAuth: wrong password returns 401 with no-store": call with `wrongAuthHeader` (`user1`, wrong password). Expect status 401, `Cache-Control` `no-store`, body `Error 401: incorrect passwd for basic auth\n`, and no `WWW-Authenticate` header.
3. Add test "verifyAuth: unknown username returns 401 with no-store": same expectations, using `encodeBasicAuth("nobody", "x")`.
4. Add test "verifyAuth: correct password returns null": expect `null`. Add test "verifyAuth: empty BASIC_AUTH returns null": set `env.BASIC_AUTH = {}` and expect `null` with no header.
5. Add test "wrong password through fetch keeps 401 body and adds no-store": `workerFetch(ctx, new Request(BASE_URL, { headers: wrongAuthHeader }))`. Expect status 401, `Cache-Control` `no-store`, and body `Error 401: incorrect passwd for basic auth\n`.

Run: `npm run test:factory`.
Expected now: the no-store assertions in tests 1, 2, 3 and 5 fail (header missing). In test 2 and 3 the call to `verifyAuth` throws `WorkerError` instead of returning, so they fail as well. The null tests (4) already pass.

Commit: `test: failing tests for no-store on basic-auth 401 responses`

## Task 2: Implement in `worker/pages/auth.ts`

1. Missing header branch: add `"Cache-Control": "no-store"` to the existing headers object, next to `WWW-Authenticate`.
2. Wrong credentials branch: replace `throw new WorkerError(401, "incorrect passwd for basic auth")` with `return new Response("Error 401: incorrect passwd for basic auth\n", { status: 401, headers: { "Cache-Control": "no-store" } })`. Do not add `WWW-Authenticate`. Keep the `WorkerError` import, which `decodeBasicAuth` still uses.
3. Update the comment above `verifyAuth`: replace "throw WorkerError if auth failed" with "return a 401 response (Cache-Control: no-store) if auth failed". Leave the 400 throw in `decodeBasicAuth` unchanged.
4. Do not edit `worker/index.ts`, `common.ts` or any caller: they already return a non-null `verifyAuth` result unchanged.

Run: `npm run test:factory`. Expected: all tests pass, including the new ones and the existing 401 tests in `basicAuth.spec.ts`.
Run: `npm run check:factory`. Expected: no lint or type errors.

Commit: `fix: send Cache-Control no-store on basic-auth 401 responses`

## Acceptance criteria map

- Missing header response (401, no-store, body, `WWW-Authenticate`): tests 1 and Task 2 step 1.
- Wrong password or unknown username (401, no-store, body): tests 2 and 3, Task 2 step 2.
- Through `fetch`: test 5.
- Correct password returns `null`; empty `BASIC_AUTH` skips auth: test 4.
- Existing tests pass and files stay formatted: final `npm run test:factory`; the factory formats the change's files.

## Notes

- The live WebSocket route loses `Access-Control-Allow-Origin` on a wrong-password 401 (spec risk). No test is added, since WebSocket handshakes do not use CORS.
- Rollback: revert the commit.
