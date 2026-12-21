# Plan: read the test database address from FACTORY_DB_URL (issue-97)

Tier: medium. Tasks: 3. Test command: `npm run test:factory` (the only test command used).

## Task 1: parser, tests first (criteria 1, 2, 3, 7, 9)
Files: `shared/test/dbConfig.spec.ts` (new), `shared/dbConfig.ts` (new).
1. Write `shared/test/dbConfig.spec.ts` importing `parseDbUrl` from `../dbConfig`, with tests:
   - full URL `postgres://user:pass@host:5432/dbname` gives `{ host: "host", port: 5432, database: "dbname" }`; `postgresql:` also accepted.
   - no port gives 5432.
   - percent-encoded database name is decoded (`/my%20db` gives `my db`).
   - bracketed IPv6 host loses its brackets.
   - refused with an Error: not a URL, `mysql://` scheme, `postgres:///db` (no host), `postgres://host:5432/` (no database). Every refused input includes the password `s3cretpw` (for example `not a url s3cretpw`). Each message is non-empty and contains neither the password `s3cretpw` nor the full input URL.
2. Run `npm run test:factory`. Expected: the new file fails (module missing).
3. Create `shared/dbConfig.ts` exporting `parseDbUrl(url)` on the global `URL`: wrap `new URL` in try/catch (message never includes the input), check protocol is `postgres:` or `postgresql:`, host non-empty (strip `[` `]`), port `Number(u.port)` or 5432, database `decodeURIComponent(pathname.slice(1))` non-empty. Messages name `FACTORY_DB_URL` and never echo the input.
4. Run `npm run test:factory`. Expected: pass. Shared project includes the file; if it does not, confirm in `vitest.config.js` and report.
5. Commit: `Add parseDbUrl for Postgres URLs`.

## Task 2: env reader (criterion 4)
Files: `shared/test/dbConfig.spec.ts`, `shared/dbConfig.ts`.
1. Add tests for `readDbConfigFromEnv`: `{}` and `{ FACTORY_DB_URL: "" }` throw an Error whose message contains `FACTORY_DB_URL`; a valid env object returns the parsed config.
2. Run `npm run test:factory`. Expected: new tests fail.
3. Add `readDbConfigFromEnv(env = process.env)`: throws if the variable is unset or empty, else returns `parseDbUrl(value)`.
4. Run `npm run test:factory`. Expected: pass.
5. Commit: `Add readDbConfigFromEnv`.

## Task 3: live SSLRequest test (criteria 4 to 7)
File: `shared/test/dbConfig.spec.ts`.
1. Add one live test with a timeout of 15000 ms: call `readDbConfigFromEnv()` (a missing variable fails, never skips); `console.log` only the text `FACTORY_DB_URL`, never its value; open `net.connect({ host, port })`; on connect write an 8-byte buffer (`writeUInt32BE(8, 0)`, `writeUInt32BE(80877103, 4)`); collect data. Pass only if the first and only data is exactly one byte equal to `N` or `S` (wait briefly after the first chunk for extra bytes; a close or `end` with no reply, extra bytes or another value rejects). A 10 s timer destroys the socket and rejects with `nothing answered from <host>:<port> within 10 seconds`, with no URL or password. Handle `error` events with a message naming host and port only.
2. Run `npm run test:factory`. Expected: pass against the local test database (`FACTORY_DB_URL` is set by the runner; do not start services or hard-code values).
3. Check `git status`: only `shared/dbConfig.ts` and `shared/test/dbConfig.spec.ts` are new, with no change to `package.json`, the lockfile, `worker/` or `frontend/` (criterion 8).
4. Commit: `Add live SSLRequest test against FACTORY_DB_URL`.

## Coverage
- 1, 2, 3, 7: Task 1. 4: Tasks 2 and 3. 5, 6: Task 3. 8: Task 3 step 3. 9: Task 1 step 4.
- Not verifiable here: behaviour with a database that stalls (criterion 6) is checked by code reading, not by a test.
