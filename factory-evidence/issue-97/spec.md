# Read the test database address from FACTORY_DB_URL (issue-97, #97, KAN-15)

## Problem
The tests receive the test database address as `FACTORY_DB_HOST` and `FACTORY_DB_PORT` and also as one URL in `FACTORY_DB_URL`. Nothing in the repository reads the URL form, so code that only has the URL cannot find the database.

## Goals
- Add `shared/dbConfig.ts` with a parser that turns a Postgres URL (for example `postgres://user:pass@host:5432/dbname`) into `{ host, port, database }`.
- Add tests in the `Shared` vitest project: unit tests for the parser, and one test that reads the real `FACTORY_DB_URL` and checks that the server answers a Postgres SSLRequest.
- Use only Node built-ins; add no dependency.

## Non-goals
- Any change in `worker/` or `frontend/`.
- Changing how `FACTORY_DB_HOST` or `FACTORY_DB_PORT` are used, or wiring the helper into application code.
- Authenticating to or querying the database.

## Design
`shared/dbConfig.ts` exports `parseDbUrl(url: string): { host: string; port: number; database: string }`, built on the global `URL` class. Port defaults to 5432 when the URL has none. The database is the path without its leading slash (URL-decoded). A string that does not parse, has a protocol other than `postgres:` or `postgresql:`, has no host, or has no database name throws an Error with a clear message. Error messages never include the input URL, user or password; they may name the variable `FACTORY_DB_URL`.

A second export, `readDbConfigFromEnv(env = process.env)`, reads `FACTORY_DB_URL`. When it is unset or empty it throws an Error naming `FACTORY_DB_URL`. It then calls `parseDbUrl`.

Tests go in `shared/test/dbConfig.spec.ts`:
- Parser unit tests: full URL; default port 5432; database name; percent-encoded names; bad URL, wrong scheme, missing host and missing database refused with a clear message; the message does not contain the password.
- Env-reading unit test: a missing variable gives an error naming `FACTORY_DB_URL`.
- One live test: it calls `readDbConfigFromEnv()` (so a missing variable fails the test; it never skips), opens a `node:net` connection to the parsed host and port, writes the 8-byte SSLRequest (length 8, code 80877103, both big-endian 32-bit) and expects a single-byte reply `N` or `S`; extra bytes, other values, or a close with no reply fail the test. It logs only the variable name, never its value. A 10-second timer destroys the socket and fails with a message that names the host and port but not the URL or password, and says nothing answered. The test timeout is set above 10 seconds so this message is the one shown.

### Repository type
TypeScript application repository with a `Shared` vitest project; the change is a new helper and its test file only.

## Alternatives
- Parse with a regular expression: rejected, `URL` handles encoding, IPv6 and ports with less code.
- Use the `pg` package or a connection-string library: rejected, the ticket requires no new dependency.
- Open a full Postgres connection: rejected, the SSLRequest needs no credentials and shows that a Postgres server answers.

## Acceptance criteria
1. `parseDbUrl("postgres://user:pass@host:5432/dbname")` returns `{ host: "host", port: 5432, database: "dbname" }`.
2. A URL without a port returns port 5432.
3. A bad URL, a non-postgres scheme, a missing host or a missing database name throws an error with a clear message that contains neither the password nor the full URL.
4. When `FACTORY_DB_URL` is missing or empty, reading the configuration fails with a message naming `FACTORY_DB_URL`, and the live test fails instead of skipping.
5. The live test connects with `node:net` to the host and port parsed from the real `FACTORY_DB_URL`, sends the 8-byte SSLRequest and passes only when the answer is one byte, `N` or `S`.
6. If nothing answers within 10 seconds the live test fails with a message saying so.
7. No test output or error message prints the password or the full URL; the live test logs only the variable name.
8. `package.json` and the lockfile are unchanged, and nothing under `worker/` or `frontend/` changes.
9. The new tests run in the `Shared` vitest project.

## Risks and rollback
- The live test needs the test database reachable, as the factory's tests have it; if `FACTORY_DB_URL` is absent in some environment, the test fails by design (the ticket forbids skipping).
- Tier is medium; the change adds only a helper and a test, so I see no reason to raise it.
- Secret leakage through error messages is handled by never echoing the input.
- Rollback: delete `shared/dbConfig.ts` and its test; nothing else depends on them.

## Assumptions
- The `Shared` vitest project already includes `shared/test/*.spec.ts`; the build will confirm.
- `postgres:` and `postgresql:` are the accepted schemes.
- IPv6 hosts in brackets have their brackets removed so `node:net` can connect.

## Open questions
None
