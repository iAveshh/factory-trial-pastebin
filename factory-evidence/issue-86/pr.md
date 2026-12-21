# Check that the test database answers (issue-86)

## Why

Nothing checks that the Postgres the test environment provides answers at the given host and port, using only Node built-ins.

## What changed

Planned: one new test, `shared/test/dbping.spec.ts`, in the `Shared` vitest project. It reads `FACTORY_DB_HOST` and `FACTORY_DB_PORT`, sends a Postgres SSLRequest over `node:net`, and expects a single byte `N` or `S`. It fails (never skips) when a variable is missing, times out after 10 seconds with a clear message, and logs variable names only.

## How verified

Not built yet. Plan: run `npm run test:factory` with the database variables set and check the new test passes, plus the missing-variable and timeout paths.

## Risk and rollback

Test-only change with no new dependency. Roll back by deleting the test file.

## Out of scope

Anything in `worker/` or `frontend/`, queries or authentication, and changes to configuration or CI.
