# Add integration tests for Postgres and Pub/Sub (issue-78, #78, KAN-10)

## Problem

The paste service will move its storage to Postgres and publish events to Pub/Sub. No test proves today that the test environment can reach a real Postgres or a Pub/Sub emulator, so nobody knows whether the services the factory starts for the tests work.

## Goals

- Add `shared/test/services.spec.ts`: it uses the services the factory starts, checks Postgres with `select 1 as one` and checks the Pub/Sub emulator by creating and listing a topic.
- Add `shared/test/testcontainers.spec.ts`: it starts its own pinned Postgres container, runs `select 1 as one` and stops the container.
- Add `pg`, `@types/pg` and `@testcontainers/postgresql` as dev dependencies with pnpm.

## Non-goals

- Changing the worker's storage or any code in `worker/` or `frontend/`.
- Moving the paste service to Postgres or Pub/Sub.
- Any production code change.

## Design

Both files go in `shared/test/`, run by the `Shared` vitest project (node environment) through `npm run test:factory`.

### services.spec.ts

- A helper reads a variable from `process.env` and throws an error naming the variable when it is missing or empty. The tests fail; they never skip.
- Postgres test: read `FACTORY_DB_URL`, connect with `pg` `Client` (connection string from the env, nothing hard-coded), run `select 1 as one`, expect `rows[0].one` to be 1, and always `end()` the client.
- Pub/Sub test: read `FACTORY_EVENTS_PUBSUB_HOST` and `FACTORY_EVENTS_PROJECT`. `PUT http://<host>/v1/projects/<project>/topics/pastes-created` through `fetch`; accept 200 and 409 (already exists), fail on any other status. Then `GET /v1/projects/<project>/topics` and expect the list to contain `projects/<project>/topics/pastes-created`.
- Each test logs one line naming the variable it read (the name only, never the value).
- `FACTORY_EVENTS_PROJECT` is required by the Pub/Sub test and checked in the same way. The ticket names only two variables in the missing-variable criterion; checking this one too is a small extension.

### testcontainers.spec.ts

- `PostgreSqlContainer` from `@testcontainers/postgresql` with image `postgres:16.16@sha256:ecbbbb0453093dc78b6b392958709fe7a7c631c1e860f0123ef4938c2c5246ea`.
- Start it in the test (or `beforeAll`), connect with `pg` through the container's connection URI, run `select 1 as one`, and stop the container in `afterAll`/`finally`. Test and hook timeout is 120 seconds.

### Dependencies

`pnpm add -D pg @types/pg @testcontainers/postgresql` (run as `npx --yes pnpm@10`), updating `pnpm-lock.yaml`. Dependencies are added to the workspace where the `Shared` project resolves them (root unless the repo has a `shared` package).

## Alternatives

- Skip the tests when a variable is missing: rejected, a skipped test would hide a broken environment.
- Use the Google Pub/Sub client library instead of REST: rejected, it adds a dependency and the ticket asks for the REST API.
- One combined test file: rejected, the two files test different things (factory-started services versus self-started container) and can fail independently.

## Acceptance criteria

- With `FACTORY_DB_URL` unset, the Postgres test in `services.spec.ts` fails with a message containing `FACTORY_DB_URL`; it is not skipped.
- With `FACTORY_EVENTS_PUBSUB_HOST` unset, the Pub/Sub test fails with a message containing `FACTORY_EVENTS_PUBSUB_HOST`; it is not skipped.
- With the factory services running, `services.spec.ts` passes: `select 1 as one` returns 1, and the topic list includes `pastes-created` after the PUT (200 or 409).
- `testcontainers.spec.ts` passes in `npm run test:factory`: it starts the pinned Postgres image, gets 1 from `select 1 as one`, and stops the container; its timeout is 120 seconds.
- Each test in `services.spec.ts` logs one line with a variable name and no variable value.
- `pg`, `@types/pg` and `@testcontainers/postgresql` are in `devDependencies` and `pnpm-lock.yaml` is updated.
- `services.spec.ts` contains no hard-coded password or URL (only the path template and the topic name).
- Nothing under `worker/` or `frontend/` changes.

## Risks and rollback

- Tier: medium as given; the change touches only tests and dev dependencies, so it does not look riskier.
- The testcontainers test needs a Docker daemon and to pull the image; if the CI runner has no Docker it fails. That is the signal the ticket wants, but it may need a person to fix the runner. Mitigation: the 120 s timeout covers a first pull.
- New dev dependencies add supply-chain surface; they are dev-only and the lockfile pins them.
- Logging must not print values (the DB URL may hold a password).
- Rollback: revert the commit; no production code or data is affected.

## Assumptions

- The factory starts Postgres and the Pub/Sub emulator and sets `FACTORY_DB_URL`, `FACTORY_EVENTS_PUBSUB_HOST` and `FACTORY_EVENTS_PROJECT` when it runs `npm run test:factory`.
- `FACTORY_EVENTS_PUBSUB_HOST` is `host:port` without a scheme, so the URL is built as `http://<host>/...`.
- A Docker daemon is available where `npm run test:factory` runs.
- The Pub/Sub emulator answers 200 on topic creation and 409 when it exists.

## Open questions

- None.
