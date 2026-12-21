# Review: issue-78

## Spec compliance

- `shared/test/services.spec.ts`: Postgres `select 1 as one` via `FACTORY_DB_URL`; Pub/Sub PUT (200/409) then topic list check; `requireEnv` throws naming the variable (no skip); logs variable names only; no hard-coded URL or password. Met.
- `shared/test/testcontainers.spec.ts`: pinned `postgres:16.16@sha256:...` image, `select 1 as one`, container stopped in `afterAll`, 120 s timeouts. Met.
- `pg`, `@types/pg`, `@testcontainers/postgresql` in `devDependencies`; `pnpm-lock.yaml` updated. Met.
- Nothing under `worker/` or `frontend/` changed (diff touches only `package.json`, `pnpm-lock.yaml` and the two spec files). Met.

## Findings

1. `npm run check:factory` failed with 3 lint errors (unsafe `any` member access on `rows[0].one` in both specs, unnecessary type assertion on `list.json()`). Resolved: typed the query result `query<{ one: number }>`, used `rows[0]?.one`, and used `json<T>()`. Committed and pushed (400a485). `npm run check:factory` now exits 0 and `npm run test:factory` passes (42 files, 341 tests).
2. The missing-variable behaviour is covered by a test of `requireEnv` (unset and empty), not by running the Postgres or Pub/Sub test with the variable unset. Open, low: the logic is shared, so the risk is small.

## Open

- Finding 2 (low, not changed).
