# Add integration tests for Postgres and Pub/Sub

## Why

No test proved that the test environment can reach a real Postgres or a Pub/Sub emulator. The paste service is meant to move to them, so a broken environment should fail loudly first.

## What changed

- `shared/test/services.spec.ts`: uses the factory-started services. It runs `select 1 as one` against Postgres (`FACTORY_DB_URL`), creates the `pastes-created` topic on the Pub/Sub emulator over REST (200 or 409 accepted) and checks that the topic list contains it. A missing or empty variable fails the test with the variable's name; it never skips. Each test logs only variable names. There is also a small test of the env helper.
- `shared/test/testcontainers.spec.ts`: starts its own digest-pinned `postgres:16.16` container, runs `select 1 as one` and stops the container. Timeouts are 120 seconds.
- `pg`, `@types/pg` and `@testcontainers/postgresql` added as dev dependencies; `pnpm-lock.yaml` updated.
- Lint errors found during verification (untyped query rows, a redundant type assertion) were fixed.

## How verified

- `npm run test:factory` and `npm run check:factory` (eslint and tsc): exit code 0; 42 files, 341 tests passed, including both new specs.
- AC1: shared/test/services.spec.ts, "requireEnv names the missing variable" (helper used by the Postgres test; the test itself was not run with the variable unset) - passed
- AC2: shared/test/services.spec.ts, "requireEnv names the missing variable" (helper used by the Pub/Sub test; the test itself was not run with the variable unset) - passed
- AC3: shared/test/services.spec.ts, "reaches Postgres" and "reaches the Pub/Sub emulator" - passed
- AC4: shared/test/testcontainers.spec.ts, "answers select 1" (120 s timeouts) - passed
- AC5: code review of the log lines in shared/test/services.spec.ts (variable names only) - passed
- AC6: review of `package.json` and `pnpm-lock.yaml` - passed
- AC7: code review of shared/test/services.spec.ts (no hard-coded URL or password) - passed
- AC8: diff touches only `package.json`, `pnpm-lock.yaml` and the two spec files - passed
- Security review found no open problems.
- Not verified: behaviour on a runner without a Docker daemon.

## Risk and rollback

Tests and dev dependencies only; no production code changes. The testcontainers test needs a Docker daemon and an image pull, and fails if Docker is missing. New dev dependencies add supply-chain surface, pinned by the lockfile. Revert the commit to roll back.

## Out of scope

Changing the worker's storage, moving the paste service to Postgres or Pub/Sub, and anything in `worker/` or `frontend/`.
