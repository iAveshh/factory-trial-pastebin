# Check that the test database answers (issue-86, #86, KAN-11)

## Problem

The test environment can provide a Postgres through `FACTORY_DB_HOST` and `FACTORY_DB_PORT`, but no test checks, using only Node's built-in modules, that a database really answers at that host and port.

## Goals

- Add `shared/test/dbping.spec.ts`, picked up by the existing `Shared` vitest project (node environment, include `shared/test/**/*.spec.ts`).
- The test proves the endpoint speaks the Postgres protocol by getting a one-byte answer to an SSLRequest.
- Misconfiguration and an unreachable database produce clear failures.

## Non-goals

- Anything in `worker/` or `frontend/`.
- Authenticating, running queries, or using `FACTORY_DB_URL`.
- Adding a dependency or changing `vitest.config.js`, `factory.yaml` or CI.

## Design

One new test file, no production code. It uses only `node:net`.

1. Read `FACTORY_DB_HOST` and `FACTORY_DB_PORT` from `process.env`. If one is missing or empty, the test fails (an `expect`/throw, never `skip`) with a message naming that variable. A port that is not an integer in 1-65535 also fails, naming `FACTORY_DB_PORT`.
2. Log one line naming the variables read (names only, never values), e.g. `dbping: read FACTORY_DB_HOST, FACTORY_DB_PORT`.
3. Open a TCP connection with `net.connect({ host, port })`. On connect, write the 8-byte SSLRequest: Buffer with `writeUInt32BE(8, 0)` and `writeUInt32BE(80877103, 4)`.
4. Wait for the first data event. Expect exactly one byte, equal to `N` (0x4E) or `S` (0x53); otherwise fail with a message that gives the received length and byte value but not host or port.
5. Timeout: if there is no answer in 10 seconds (connect or response), destroy the socket and reject with "no answer from the test database within 10 seconds". The vitest per-test timeout for this test is set above 10 s (e.g. 15 s) so our message surfaces rather than vitest's. Connection errors reject with a clear message. The socket is always destroyed at the end.
6. Failure messages never include the values of the variables. Connection errors (e.g. ECONNREFUSED) carry host and port in `err.message`, so they are mapped to a fixed message that uses only the error `code`, never `err.message`.
7. Failure paths (bad answer, no answer, refused connection) may be checked with a local `node:net` stub server on an ephemeral port, which stays within "Node built-ins only". The test run's `npm run test:factory` command is used as the ticket states.

The test is in the `Shared` project, so it runs under `npm run test:factory`.

## Alternatives

- Use the `pg` package and run `SELECT 1`: stronger, but adds a dependency and needs credentials; rejected by the ticket.
- Plain TCP connect without a protocol message: only proves a port is open, not that Postgres answers.
- Skip when variables are absent: hides misconfiguration; the ticket requires failing.

## Acceptance criteria

- `shared/test/dbping.spec.ts` imports only Node built-ins (`node:net`) and vitest; `package.json` and the lockfile are unchanged.
- With `FACTORY_DB_HOST` unset or empty, the test fails with a message containing `FACTORY_DB_HOST`; likewise for `FACTORY_DB_PORT`. The test is never skipped.
- With both set to a live Postgres, the test sends the 8-byte SSLRequest (length 8, code 80877103, big-endian) and passes on a single-byte `N` or `S` answer.
- Any other answer (different byte or more than one byte) fails.
- If nothing answers within 10 seconds, the test fails with a message stating that no answer arrived within 10 seconds.
- The test writes one log line naming `FACTORY_DB_HOST` and `FACTORY_DB_PORT`, and neither their values nor `FACTORY_DB_URL` appear in output.
- `npm run test:factory` passes with the new test included.
- No file under `worker/` or `frontend/` changes.

## Risks and rollback

- The test depends on the environment's database being up; if it is not, `npm run test:factory` fails by design. Local runs without the variables also fail by design.
- A hung connection could stall the run; mitigated by the 10 s timeout and always destroying the socket.
- Leaking host or port values in logs; mitigated by naming variables only.
- Repository type: test-only change, no runtime, deploy or data impact. Tier looks fine as medium.
- Rollback: delete the one test file.

## Assumptions

- The test runs where `FACTORY_DB_HOST` and `FACTORY_DB_PORT` are set by the test environment, as the run notes say.
- A Postgres server answers an SSLRequest with `N` or `S` before authentication, so no credentials are needed.
- Failing on an invalid port value (non-numeric or out of range) fits "clear message" and is allowed.

## Open questions

None
