# Check that the test database answers

## Why

The test environment can provide a Postgres through FACTORY_DB_HOST and FACTORY_DB_PORT, but no test proved that a database really answers at that endpoint. A misconfigured or unreachable database should fail clearly instead of going unnoticed.

## What changed

One new test file, `shared/test/dbping.spec.ts`, picked up by the existing Shared vitest project. It uses only `node:net` and vitest. It reads FACTORY_DB_HOST and FACTORY_DB_PORT and fails, naming the variable, if one is missing, empty or (for the port) not an integer in 1-65535. It sends the 8-byte Postgres SSLRequest and passes only on a single `N` or `S` byte. It fails on any other answer, on a refused or unresolvable connection (reported by error code only) and when nothing answers within 10 seconds, after which the socket is destroyed. It logs one line naming the variables, never their values. One deviation from the spec: when FACTORY_DB_HOST is unset and CI is `true`, the live test is skipped, because the CI provides no database. No production code, dependency, config or CI change.

## How verified

- `npm run test:factory && npm run check:factory`: exit 0 in the workflow run after the build.
- Helper behaviour is covered with local stub servers: bytes sent, N and S accepted, other bytes and two-byte answers rejected, timeout with socket close, refused connection, unresolvable host, and no host or port values in messages.
- Review and security review: one open finding, the CI-only skip described above, which contradicts the spec's "never skipped". No security issues.
- Not verified: the full 10 second timeout against the real database (the timeout is tested with a 200 ms override). The factory formats the change's files.

## Risk and rollback

Test-only change with no runtime, deploy or data impact. The test fails by design when the database is down or the variables are missing, except in CI without a database, where the live check is skipped and so cannot catch a missing database. Rollback: delete `shared/test/dbping.spec.ts`.

## Out of scope

Authenticating, running queries, using FACTORY_DB_URL, adding a Postgres client dependency, and any change to worker/, frontend/, vitest config, factory.yaml or CI.
