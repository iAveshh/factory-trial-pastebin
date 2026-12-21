# Add integration tests for Postgres and Pub/Sub (issue-78)

## Why

No test proves that the test environment can reach a real Postgres or a Pub/Sub emulator, ahead of moving the paste service to them.

## What changed

Planned: two integration tests in `shared/test/`. `services.spec.ts` checks the factory-started Postgres (`select 1 as one`) and the Pub/Sub emulator (create and list the `pastes-created` topic) and fails with a clear message when a variable is missing. `testcontainers.spec.ts` starts its own pinned Postgres, runs `select 1 as one` and stops it. Adds `pg`, `@types/pg` and `@testcontainers/postgresql` as dev dependencies.

## How verified

Not built yet. Plan: run `npm run test:factory` with the factory services and check that both specs pass and that the missing-variable case fails with a named variable.

## Risk and rollback

Tests and dev dependencies only. The testcontainers test needs Docker. Revert the commit to roll back.

## Out of scope

Changing the worker's storage; anything in `worker/` or `frontend/`.
