# Add integration tests for Postgres and Pub/Sub

## Why

No test proved that the test environment can reach a real Postgres or a Pub/Sub emulator. The paste service is meant to move to them, so a broken environment should fail loudly first.

## What changed

- `shared/test/services.spec.ts`: uses the factory-started services. It runs `select 1 as one` against Postgres (`FACTORY_DB_URL`), creates the `pastes-created` topic on the Pub/Sub emulator over REST (200 or 409 accepted) and checks that the topic list contains it. A missing or empty variable fails the test with the variable's name; it never skips. Each test logs only variable names. There is also a small test of the env helper.
- `shared/test/testcontainers.spec.ts`: starts its own digest-pinned `postgres:16.16` container, runs `select 1 as one` and stops the container. Timeouts are 120 seconds.
- `pg`, `@types/pg` and `@testcontainers/postgresql` added as dev dependencies; `pnpm-lock.yaml` updated.
- Lint errors found during verification (untyped query rows, a redundant type assertion) were fixed.

## How verified

- `npm run test:factory`: 42 files, 341 tests passed, including both new specs.
- `npm run check:factory` (eslint and tsc): exits 0 after the lint fix.
- Review against the spec's acceptance criteria and a security review found no open problems; the only low note is that the missing-variable case is tested through the env helper, not by running the Postgres and Pub/Sub tests with the variable unset.
- Not verified: behaviour on a runner without a Docker daemon.

## Risk and rollback

Tests and dev dependencies only; no production code changes. The testcontainers test needs a Docker daemon and an image pull, and fails if Docker is missing. New dev dependencies add supply-chain surface, pinned by the lockfile. Revert the commit to roll back.

## Out of scope

Changing the worker's storage, moving the paste service to Postgres or Pub/Sub, and anything in `worker/` or `frontend/`.
