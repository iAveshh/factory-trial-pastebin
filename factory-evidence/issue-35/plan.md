# Plan: refuse expirations shorter than 60 seconds (issue-35)

Commands: test `npm run test:factory`, typecheck `npm run typecheck`, install `npx --yes pnpm@10 install --frozen-lockfile`. No other project command is used.

## Task 1: Failing tests for short expirations (POST and PUT)

Files: `worker/test/uploadOptions.spec.ts` (tests only).

1. Add `createFormData` to the imports from `./testUtils.js` (it is exported there; `workerFetch` is already imported).
2. Add a helper in the spec that POSTs `{ c: blob, e }` through `workerFetch(ctx, new Request(BASE_URL, { method: "POST", body: createFormData(...) }))` and returns `{ status, text }`. `uploadExpectStatus` does not return the message, so the helper reads it.
3. Add test `expire shorter than 60 seconds is refused`: for `e` of `30s`, `0`, `59` and `0.5m`, expect status 400 and text containing `expiration must be at least 60 seconds`.
4. Add test `expire of at least 60 seconds is accepted`: `upload(ctx, { c, e: "60" })` and `e: "1m"` both return `expirationSeconds` 60.
5. Add a PUT test: upload `{ c, e: "1d" }`, then PUT to the returned URL with `{ c, e: "30s" }` (using `url: uploadResp.manageUrl` and `method: "PUT"` as in `worker/test/roles.spec.ts`; the expiration check runs before the PUT password check). Expect 400 with the same message.
6. The existing "expire with option e" test already covers the default (`""`) and the `100d` clip. Keep it unchanged; it must stay green.
7. Run `npm run test:factory`. Expected: the new refusal tests fail (the current code returns 200); everything else passes.
8. Commit: `test: expect 400 for expirations under 60 seconds (#35)`.

## Task 2: Implement the minimum in the write handler

Files: `worker/handlers/handleWrite.ts`.

1. Add the constant `const MIN_EXPIRATION_SECONDS = 60` near the top of the file, below the imports.
2. After the `expirationSeconds === null` check (around line 131) and before the `maxExpiration` clipping, add `if (expirationSeconds < MIN_EXPIRATION_SECONDS) { throw new WorkerError(400, "expiration must be at least 60 seconds") }`.
3. Leave `shared/parsers.ts`, `handleMPU.ts` and `PASTE_EXPIRE_SPECIFIED_MIN` untouched.
4. Run `npm run test:factory`. Expected: all tests pass, including the Task 1 tests.
5. Run `npm run typecheck`. Expected: no errors.
6. If another existing test uploads with an expiration under 60 seconds and now fails, change that test's value to 60 or more. The behaviour change is the ticket's request. Do not weaken the new check.
7. Commit: `feat: refuse expirations shorter than 60 seconds (#35)`.

## Task 3: Format

1. `pnpm fmt` runs prettier over the whole repository. If it is permitted in the build, run it and check that the diff touches only the two changed files. Otherwise keep the code in the existing style: no semicolons, double quotes, 2-space indent. CI rejects unformatted files.
2. Re-run `npm run test:factory`. Expected: green.
3. Commit only if the formatter changed anything: `style: format (#35)`.

## Acceptance criteria map

| Criterion | Task |
| --- | --- |
| `e=30s` gives 400 with the message | 1 (step 3), 2 |
| `e=0` gives 400 with the message | 1 (step 3), 2 |
| `e=60` succeeds with 60 | 1 (step 4), 2 |
| `e=1m` succeeds with 60 | 1 (step 4), 2 |
| No `e` uses the default | 1 (step 6, existing test) |
| `100d` is still clipped to the maximum | 1 (step 6, existing test) |
| PUT with a short `e` is refused (spec assumption) | 1 (step 5), 2 |

## Risks

- A short expiration in an existing test could fail after the change; Task 2 step 6 covers it.
- Rollback: revert the commits.
