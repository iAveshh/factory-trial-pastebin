# Read the test database address from FACTORY_DB_URL

## Why
Code that only has `FACTORY_DB_URL` could not find the test database, because nothing in the repository parsed the URL form.

## What changed
Added `shared/dbConfig.ts` with `parseDbUrl`, which turns a Postgres URL into host, port (default 5432) and database. It refuses bad input with messages that never include the URL or password. It also has `readDbConfigFromEnv`, which reads `FACTORY_DB_URL` and fails with a message naming the variable when it is unset or empty. Added `shared/test/dbConfig.spec.ts` in the Shared project. It has parser and env unit tests, plus one live test that sends a Postgres SSLRequest over `node:net` to the real database and expects a single `N` or `S` byte, with a 10-second timeout. Only Node built-ins are used.

## How verified
`npm run test:factory` passed: 41 files, 346 tests, including the new tests and the live test against the factory's test database. `npm run check:factory` (eslint and tsc) passed. A first typecheck failure in the live test was fixed and committed.
- AC1: shared/test/dbConfig.spec.ts "parseDbUrl parses a full URL" - passed
- AC2: shared/test/dbConfig.spec.ts "parseDbUrl defaults the port to 5432" - passed
- AC3: shared/test/dbConfig.spec.ts "parseDbUrl refuses bad input without echoing it" - passed
- AC4: shared/test/dbConfig.spec.ts "readDbConfigFromEnv throws naming the variable when unset or empty"; the live test calls `readDbConfigFromEnv()` and has no skip - passed
- AC5: shared/test/dbConfig.spec.ts "test database answers an SSLRequest with N or S" - passed
- AC6: the 10-second timer in the live test fails with a message naming host and port. Checked by code review only, because the timeout path was not triggered - not verified
- AC7: "refuses bad input without echoing it" asserts that the password and the URL are absent, and the live test logs only the variable name - passed
- AC8: `git diff --stat` shows no change to `package.json`, the lockfile, `worker/` or `frontend/` - passed
- AC9: the new spec runs in the Shared project in the full vitest run - passed

## Risk and rollback
Low: a new helper and its test only. The live test fails by design when `FACTORY_DB_URL` is absent or the database is unreachable. Rollback is deleting `shared/dbConfig.ts` and `shared/test/dbConfig.spec.ts`.

## Out of scope
Anything in `worker/` or `frontend/`, changing how `FACTORY_DB_HOST` and `FACTORY_DB_PORT` are used, wiring the helper into application code, and authenticating to or querying the database.
