# Add a GET /version endpoint (issue-47, #47)

## Problem
Operators cannot tell which version of the service is running. There is no endpoint that reports it.

## Goals
- `GET /version` returns 200 with the JSON body `{"version":"1.0.0"}`.
- The version lives in one constant in `shared/constants.ts`, and its value is a semantic version (`MAJOR.MINOR.PATCH`, for example `1.0.0`).
- The response carries `Content-Type: application/json` and `Cache-Control: no-store`, as `/health` does.

## Non-goals
- Response headers on other routes.
- Changing `/health` behaviour.
- Deriving the version from `package.json` or the build.
- Handling `HEAD` or other methods on `/version`.
- Pre-release or build-metadata suffixes (`1.0.0-rc.1`, `+build`): the constant is plain `major.minor.patch`.

## Design
Repository type: Cloudflare Worker service (TypeScript).
- `shared/constants.ts`: add `export const VERSION = "1.0.0"`. The value must be a semantic version of the form `major.minor.patch`: three non-negative integers separated by dots, no leading zeros, no suffix. A test enforces this (below).
- `worker/index.ts`, `handleNormalRequest`: next to the `/health` check, add a branch for `GET` with exact pathname `/version` that returns `new Response(JSON.stringify({ version: VERSION }), { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } })`. The query string is ignored, as for `/health`.
- New test `worker/test/version.spec.ts`, modelled on `worker/test/health.spec.ts`; it checks the exact headers, that the body value equals `VERSION`, and that `VERSION` matches the semver pattern `/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/`.
- The CORS header is added later in `handleRequest` as for `/health`; no change needed.
- Operational note: a paste whose name is `version` is shadowed for GET, as `health` already is. No API change otherwise.

## Alternatives
- Read the version from `package.json` at build time: needs build tooling; the ticket asks for one constant.
- Add the version to `/health`: changes an existing contract; the ticket asks for a new endpoint.
- Allow any string as the version: rejected on review feedback; a semver format keeps the value comparable and machine-readable.

## Acceptance criteria
- `GET /version` returns status 200 and body `{"version":"1.0.0"}`.
- The response has `Content-Type: application/json` and `Cache-Control: no-store`.
- The body value equals the constant exported from `shared/constants.ts`, the only place the version is defined.
- The exported `VERSION` constant matches `/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/` (semantic version `major.minor.patch`), and a test asserts it. The test also checks the pattern itself against negative samples (`1.0`, `v1.0.0`, `01.0.0`, `1.0.0-rc.1`), which it must reject.
- `GET /version?x=1` returns the same response; `/version/` is not special-cased.
- Non-GET methods on `/version` keep their pre-change status codes.
- Existing tests still pass and the new test covers the endpoint.

## Risks and rollback
- Low risk: one added route and one constant. Shadowing a paste named `version` on GET is the only behaviour change.
- A future edit that sets a non-semver value is caught by the format test.
- Tier is medium; no change looks riskier than that.
- Rollback: revert the commit; no data or config migration.
- The ticket and the revision feedback contain no instructions aimed at the factory.

## Assumptions
- The constant is named `VERSION`.
- Exact-path matching (as `/health`) is wanted.
- "Semantic version" means the plain `major.minor.patch` form; pre-release and build suffixes are not needed.

## Open questions
None
