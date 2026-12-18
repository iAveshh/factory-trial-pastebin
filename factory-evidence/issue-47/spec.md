# Add a GET /version endpoint (issue-47, #47)

## Problem
Operators cannot tell which version of the service is running. There is no endpoint that reports it.

## Goals
- `GET /version` returns 200 with the JSON body `{"version":"1.0.0"}`.
- The version lives in one constant in `shared/constants.ts`.
- The response carries `Content-Type: application/json` and `Cache-Control: no-store`, as `/health` does.

## Non-goals
- Response headers on other routes.
- Changing `/health` behaviour.
- Deriving the version from `package.json` or the build.
- Handling `HEAD` or other methods on `/version`.

## Design
Repository type: Cloudflare Worker service (TypeScript).
- `shared/constants.ts`: add `export const VERSION = "1.0.0"`.
- `worker/index.ts`, `handleNormalRequest`: next to the `/health` check, add a branch for `GET` with exact pathname `/version` that returns `new Response(JSON.stringify({ version: VERSION }), { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } })`. The query string is ignored, as for `/health`.
- New test `worker/test/version.spec.ts`, modelled on `worker/test/health.spec.ts`; it checks the exact headers and that the body value equals `VERSION`.
- The CORS header is added later in `handleRequest` as for `/health`; no change needed.
- Operational note: a paste whose name is `version` is shadowed for GET, as `health` already is. No API change otherwise.

## Alternatives
- Read the version from `package.json` at build time: needs build tooling; the ticket asks for one constant.
- Add the version to `/health`: changes an existing contract; the ticket asks for a new endpoint.

## Acceptance criteria
- `GET /version` returns status 200 and body `{"version":"1.0.0"}`.
- The response has `Content-Type: application/json` and `Cache-Control: no-store`.
- The body value equals the constant exported from `shared/constants.ts`, the only place the version is defined.
- `GET /version?x=1` returns the same response; `/version/` is not special-cased.
- Non-GET methods on `/version` keep their pre-change status codes.
- Existing tests still pass and the new test covers the endpoint.

## Risks and rollback
- Low risk: one added route and one constant. Shadowing a paste named `version` on GET is the only behaviour change.
- Tier is medium; no change looks riskier than that.
- Rollback: revert the commit; no data or config migration.
- The ticket contains no instructions aimed at the factory.

## Assumptions
- The constant is named `VERSION`.
- Exact-path matching (as `/health`) is wanted.

## Open questions
None
