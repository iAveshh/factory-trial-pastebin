# Check that the test database answers

## Why

The test environment can provide a Postgres through FACTORY_DB_HOST and FACTORY_DB_PORT, but no test proved that a database really answers at that endpoint. A misconfigured or unreachable database should fail clearly instead of going unnoticed.

## What changed

One new test file, `shared/test/dbping.spec.ts`, picked up by the existing Shared vitest project. It uses only `node:net` and vitest. It reads FACTORY_DB_HOST and FACTORY_DB_PORT and fails, naming the variable, if one is missing, empty or (for the port) not an integer in 1-65535. It sends the 8-byte Postgres SSLRequest and passes only on a single `N` or `S` byte. It fails on any other answer, on a refused or unresolvable connection (reported by error code only) and when nothing answers within 10 seconds, after which the socket is destroyed. It logs one line naming the variables, never their values. The test is never skipped. No production code, dependency, config or CI change.

## How verified

- `npm run test:factory && npm run check:factory`: exit 0 in the workflow run after the build; the live database test ran and passed. The workflow reruns it after verify.
- Helper behaviour is covered with local stub servers: bytes sent, N and S accepted, other bytes and two-byte answers rejected, timeout with socket close, refused connection, unresolvable host, and no host or port values in messages.
- Review: every acceptance criterion is met and no finding is open. Security review: no issues.
- AC1: review of the diff and imports (only node:net and vitest); package.json and lockfile unchanged - passed
- AC2: shared/test/dbping.spec.ts, "readDbConfig names a missing or empty host" and "names a missing, empty or invalid port without leaking values" - passed
- AC3: shared/test/dbping.spec.ts, "sends the 8-byte SSLRequest and accepts N", "accepts S" and the live "the test database answers an SSLRequest" - passed
- AC4: shared/test/dbping.spec.ts, "rejects any other single byte" and "rejects a two-byte answer" - passed
- AC5: shared/test/dbping.spec.ts, "times out when nothing answers and destroys the socket" (200 ms override) - passed
- AC6: shared/test/dbping.spec.ts, the live test's single log line and the no-leak assertions in the readDbConfig and error-mapping tests - passed
- AC7: `npm run test:factory` exit 0 in test-result.json - passed
- AC8: review of the diff, only one file under shared/test changed - passed
- Not verified: the full 10 second timeout against the real database (the timeout is tested with a 200 ms override). The factory formats the change's files.

## Risk and rollback

Test-only change with no runtime, deploy or data impact. The test fails by design when the database is down or the variables are missing, so a CI run without a database fails. Rollback: delete `shared/test/dbping.spec.ts`.

## Out of scope

Authenticating, running queries, using FACTORY_DB_URL, adding a Postgres client dependency, and any change to worker/, frontend/, vitest config, factory.yaml or CI.
