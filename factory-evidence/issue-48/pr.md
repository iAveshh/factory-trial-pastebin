# Send the service version in the /health response (issue-48)

## Why
The health check does not say which version answered. The version constant already exists and `/version` reports it.

## What changed
Planned: the `/health` branch in `worker/index.ts` returns `{"status":"ok","version":"<VERSION>"}` using the shared `VERSION` constant. The health tests in `worker/test/health.spec.ts` are updated for the new body.

## How verified
Not built yet. The plan is to run the updated health tests with `npm run test:factory` and `npm run typecheck`.

## Risk and rollback
Low risk. The response gains one field and the version is already public via `/version`. Roll back by reverting the PR.

## Out of scope
Any other route, including `/version`.
