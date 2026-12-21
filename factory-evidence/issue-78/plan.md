# Plan: integration tests for Postgres and Pub/Sub (issue-78)

Tier: medium. Tasks: 4. Test-only change plus dev dependencies; nothing under `worker/`, `frontend/` or production code changes. There is no `shared/package.json`, so dependencies go in the root `package.json`. `npm run test:factory` passes `--testTimeout 15000`, so the container test sets its own 120000 ms timeout per test and hook.

## Task 1: Add dev dependencies

Files: `package.json`, `pnpm-lock.yaml`.

1. Run `npx --yes pnpm@10 add -D pg @types/pg @testcontainers/postgresql`.
2. Expected: the three packages appear in `devDependencies` and the lockfile changes.
3. Run `npx --yes pnpm@10 install --frozen-lockfile`. Expected: it succeeds.
4. Commit: `KAN-10 Add pg and testcontainers dev dependencies`.

## Task 2: services.spec.ts (Postgres and Pub/Sub on factory services)

File: `shared/test/services.spec.ts`.

Write the tests first. The file does not yet exist, so the first run fails.

1. Helper `requireEnv(name)`: reads `process.env[name]`; if missing or empty, throws `Error(\`Missing required environment variable ${name}\`)`. Tests fail, never skip.
2. Test "reaches Postgres": `const url = requireEnv("FACTORY_DB_URL")`; `console.log("services: read FACTORY_DB_URL")` (name only). Create `new pg.Client({ connectionString: url })`, `connect()`, run `select 1 as one` in a try block, expect `rows[0].one` toBe 1, `await client.end()` in `finally`.
3. Test "reaches the Pub/Sub emulator": read `FACTORY_EVENTS_PUBSUB_HOST` and `FACTORY_EVENTS_PROJECT` with `requireEnv`; log one line naming `FACTORY_EVENTS_PUBSUB_HOST` and `FACTORY_EVENTS_PROJECT` (names only). Build `base = http://${host}/v1/projects/${project}`. `PUT ${base}/topics/pastes-created`; expect status 200 or 409, otherwise fail with the status. `GET ${base}/topics`; expect `topics` to contain `{ name: \`projects/${project}/topics/pastes-created\` }`.
4. No hard-coded URL or password: only the path template and the topic name.
5. Run `npm run test:factory`. Expected: `services.spec.ts` passes with the factory services set. (Without the variables, the failures name `FACTORY_DB_URL` and `FACTORY_EVENTS_PUBSUB_HOST`. The build does not unset the factory variables; the missing-variable behaviour is covered by Task 3.)
6. Commit: `KAN-10 Test the factory Postgres and Pub/Sub services`.

## Task 3: Missing-variable test for the helper

To cover the "fails, not skipped" criteria without unsetting the real variables, export nothing from the spec file. Inside `services.spec.ts` add a test "requireEnv names the missing variable": save `process.env.FACTORY_TEST_UNSET_VAR`, delete it, expect `() => requireEnv("FACTORY_TEST_UNSET_VAR")` toThrow `/FACTORY_TEST_UNSET_VAR/`; also set it to `""` and expect the same throw. Run `npm run test:factory`; expected: passes. Commit: `KAN-10 Cover the missing-variable failure`.

## Task 4: testcontainers.spec.ts

File: `shared/test/testcontainers.spec.ts`.

1. Import `PostgreSqlContainer` from `@testcontainers/postgresql` and `pg`.
2. Constant image `postgres:16.16@sha256:ecbbbb0453093dc78b6b392958709fe7a7c631c1e860f0123ef4938c2c5246ea`.
3. `beforeAll(async () => { container = await new PostgreSqlContainer(IMAGE).start(); }, 120_000)`; `afterAll(async () => { await container?.stop(); }, 120_000)`.
4. Test (timeout 120_000): connect `new pg.Client({ connectionString: container.getConnectionUri() })`, run `select 1 as one`, expect `rows[0].one` toBe 1, `end()` in `finally`.
5. Run `npm run test:factory`. Expected: passes with Docker available; the container is stopped afterwards.
6. Commit: `KAN-10 Test a self-started Postgres container`.

## Acceptance criteria map

- Missing `FACTORY_DB_URL` or `FACTORY_EVENTS_PUBSUB_HOST` fails with the name: Tasks 2 and 3.
- Services pass, `select 1` returns 1, topic listed: Task 2.
- Container test with the pinned image and 120 s timeout: Task 4.
- One log line per test with names only: Task 2.
- Dev dependencies and lockfile: Task 1.
- No hard-coded password or URL: Task 2 step 4.
- Nothing under `worker/` or `frontend/` changes: all tasks touch only `shared/test`, `package.json` and `pnpm-lock.yaml`.

## Not verified by the plan

- The CI runner needs a Docker daemon for Task 4; if it has none the test fails, which is the intended signal.
