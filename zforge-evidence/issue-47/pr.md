# Add a GET /version endpoint

## Why
Operators cannot tell which version of the service is running. A small endpoint reports it.

## What changed
- `shared/constants.ts`: new `VERSION` constant, "1.0.0", the single place the version is defined.
- `worker/index.ts`: `GET /version` (exact path, query string ignored) returns 200 with `{"version":"1.0.0"}`, `Content-Type: application/json` and `Cache-Control: no-store`, as `/health` does.
- `worker/test/version.spec.ts`: new tests for the response, the headers, the query string, `/version/` (404), non-GET statuses (POST 400, PUT 400, DELETE 404) and the semver format check with negative samples.

## How verified
- `npm run test:factory` and `npm run typecheck` both passed, with exit code 0. They include the new tests.
- Reviewed the diff against every acceptance criterion in the spec. One stray formatting change was found and reverted.
- Security review found no issues.
- Not verified: behaviour on a deployed Cloudflare environment.

## Risk and rollback
Low risk: one added route and one constant. A paste named `version` is now shadowed for GET, as `health` already is. Rollback: revert the commit. No data or config migration is needed.

## Out of scope
Headers on other routes, changes to `/health`, deriving the version from `package.json`, HEAD handling and pre-release suffixes.
