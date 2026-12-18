# Add a GET /version endpoint

## Why
Operators cannot tell which version of the service is running.

## What changed
Planned: a `VERSION` constant (`1.0.0`, a `major.minor.patch` semantic version) in `shared/constants.ts`, a `GET /version` route in `worker/index.ts` returning `{"version":"1.0.0"}` as no-store JSON like `/health`, and a new test that also checks the version format.

## How verified
Not built yet. The plan is a new worker test for the endpoint and the semver format of the constant, plus the existing test suite and typecheck.

## Risk and rollback
Low risk: one route and one constant. A paste named `version` is shadowed on GET. Roll back by reverting the commit.

## Out of scope
Response headers on other routes.
