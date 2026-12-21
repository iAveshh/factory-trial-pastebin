# Plan: check that the test database answers (issue-86)

Tier: medium. One new file, `shared/test/dbping.spec.ts`; no production code, no dependency, no config change. Only `node:net` and vitest are imported. Commands: `npm run test:factory` (the only test command), `npm run check:factory`. No formatting step (the factory formats).

All helpers live inside the spec file: `readDbConfig(env)`, `pingDb(host, port, timeoutMs)`, `startStub(handler)`. The real test calls them with `process.env`; the helper tests call them with fake env objects and `node:net` stub servers on port 0.

## Task 1: configuration reader (AC: missing/empty variables fail, invalid port fails, never skipped)

Files: create `shared/test/dbping.spec.ts`.

1. Write failing tests first, using a fake env object:
   - `readDbConfig({ FACTORY_DB_PORT: "5432" })` throws a message containing `FACTORY_DB_HOST`.
   - An empty-string host throws naming `FACTORY_DB_HOST`.
   - A missing or empty port throws naming `FACTORY_DB_PORT`.
   - Ports `abc`, `0`, `65536` and `54.3` throw naming `FACTORY_DB_PORT`.
   - A thrown message never contains the supplied host or port value (use a distinctive host such as `secret-host.invalid` and assert it is absent).
   - Valid values return `{ host, port: <number> }`.
2. Run `npm run test:factory`. Expected: fails because `readDbConfig` is not defined.
3. Implement `readDbConfig(env)`. Messages are fixed strings naming the variable only. Port must match `/^\d+$/` and be 1-65535.
4. Run `npm run test:factory`. Expected: the new tests pass and the rest stay green.
5. Commit: `test: read the test database host and port from the environment (issue-86)`.

## Task 2: SSLRequest ping against a stub (AC: 8-byte SSLRequest, single-byte N/S passes, other answers fail)

Files: `shared/test/dbping.spec.ts`.

1. Write failing tests first with `startStub(onConnection)` (a `net.createServer` listening on `127.0.0.1` port 0, closed in `afterEach`):
   - The stub records the received bytes and answers `N`. `pingDb` resolves, and the stub received exactly the 8 bytes `00 00 00 08 04 d2 16 2f` (length 8, code 80877103, big-endian).
   - The stub answers `S`. `pingDb` resolves.
   - The stub answers `X` (0x58). `pingDb` rejects with a message giving length 1 and the byte value.
   - The stub answers 2 bytes (`NN`). `pingDb` rejects with a message giving length 2.
   - The rejection message contains neither `127.0.0.1` nor the stub port.
2. Run `npm run test:factory`. Expected: fails because `pingDb` is not defined.
3. Implement `pingDb(host, port, timeoutMs = 10000)` using `net.connect({ host, port })`. On `connect` write the 8-byte SSLRequest (`writeUInt32BE(8, 0)`, `writeUInt32BE(80877103, 4)`). On the first `data` event, accept only a one-byte buffer equal to 0x4E or 0x53; otherwise reject with `unexpected answer from the test database: length <n>, first byte 0x<hh>`. Always call `socket.destroy()` in a `finally`-style settle function.
4. Run `npm run test:factory`. Expected: pass.
5. Commit: `test: ping the database with an SSLRequest (issue-86)`.

## Task 3: timeout and connection errors (AC: no answer within 10 seconds, clear errors, no leaked values)

Files: `shared/test/dbping.spec.ts`.

1. Write failing tests first:
   - A stub that accepts connections and never answers. `pingDb(host, port, 200)` rejects with `no answer from the test database within 10 seconds`. The timeout argument is only a test override; the message is fixed text, and the default stays 10000. Assert the message in this form, and assert the socket is destroyed (the stub sees the `close` event).
   - A port with nothing listening (start a stub, record its port, close it, then ping). `pingDb` rejects with a message containing the error `code` (`ECONNREFUSED`) and not containing the host or port.
   - An unresolvable host (`nonexistent.invalid`) rejects with a fixed message that contains the error `code` (assert the message matches `cannot reach the test database \(\w+\)`; do not hard-code `ENOTFOUND`, a resolver may give `EAI_AGAIN`) and not the host name.
2. Run `npm run test:factory`. Expected: fails (no timeout or error mapping yet).
3. Implement a timer that destroys the socket and rejects with the fixed timeout message (the timer covers connect and response). Implement an `error` handler that rejects with `cannot reach the test database (<err.code>)`, never using `err.message`. Clear the timer on settle.
4. Run `npm run test:factory`. Expected: pass.
5. Commit: `test: time out and map connection errors without leaking host or port (issue-86)`.

## Task 4: the real database check (AC: live Postgres passes, one log line, 15 s vitest timeout, suite green)

Files: `shared/test/dbping.spec.ts`.

1. Add `it("the test database answers an SSLRequest", ..., 15000)`. It calls `readDbConfig(process.env)`, then `console.log("dbping: read FACTORY_DB_HOST, FACTORY_DB_PORT")` (names only), then `await pingDb(host, port)`. It never uses `skip`, `skipIf` or an early return, and never touches `FACTORY_DB_URL`. The 15 s per-test timeout lets our 10 s message surface first.
2. Run `npm run test:factory` with the factory's variables set. Expected: all tests pass, including the live check, and output contains the log line but no host, port or `FACTORY_DB_URL` value.
3. Run `npm run check:factory`. Expected: passes.
4. Confirm with `git status` and `git diff --stat main` that only `shared/test/dbping.spec.ts` was added, and that `package.json`, the lockfile, `worker/` and `frontend/` are unchanged.
5. Commit: `test: check that the test database answers (issue-86)`.

## Acceptance criteria map

| Criterion | Task |
| --- | --- |
| Only `node:net` and vitest imported; package files unchanged | 2, 4 (imports; step 4.4 diff check) |
| Unset or empty variable fails naming it; never skipped | 1, 4 |
| SSLRequest bytes sent; `N` or `S` passes | 2, 4 |
| Any other answer fails | 2 |
| No answer within 10 seconds fails with that message | 3, 4 |
| One log line naming variables; no values or `FACTORY_DB_URL` in output | 1, 2, 3, 4 |
| `npm run test:factory` passes | 4 |
| No change under `worker/` or `frontend/` | 4 |

## Unverified

The live check can only be confirmed where the factory's database is up; stub-based tests cover every failure path locally.
