# Send the service version in the /health response (issue-48, #48)

## Problem
`GET /health` answers `{"status":"ok"}`, so a caller cannot tell which version of the service answered. The `VERSION` constant already exists in `shared/constants.ts` (added by part 1, issue-47) and `GET /version` reports it.

## Goals
- `GET /health` returns `{"status":"ok","version":"<version>"}`, where `<version>` is the `VERSION` constant from `shared/constants.ts`.
- The existing health tests expect the new body.

## Non-goals
- Any other route, including `/version`, which is unchanged.
- Changing the status code, headers or routing rules of `/health`.
- Defining a new version constant or changing its value.

## Design
This is a Cloudflare Worker repository. In `handleNormalRequest` in `worker/index.ts`, the `/health` branch returns `JSON.stringify({ status: "ok", version: VERSION })` instead of the literal `'{"status":"ok"}'`. `VERSION` is already imported there. Key order is `status` then `version`, so with `VERSION = "1.0.0"` the body is exactly `{"status":"ok","version":"1.0.0"}`. Status 200 and the `Content-Type: application/json` and `Cache-Control: no-store` headers stay the same. In `worker/test/health.spec.ts`, the expected body in the first two tests changes to the new body, built from the imported `VERSION` and checked as an exact string. The test that `/health/` and `/healthz` are not special-cased compares against the old body; it is updated to the new body so it still checks the right thing.

## Alternatives
- Merge `/health` and `/version` into one handler. Rejected: it widens the change to another route, which is out of scope.
- Hard-code the version string in the health body. Rejected: the ticket requires the shared constant, so there is one source of truth.

## Acceptance criteria
- `GET /health` returns 200 with the exact body `{"status":"ok","version":"<VERSION>"}`, where `<VERSION>` is the value of the constant in `shared/constants.ts` (currently `1.0.0`).
- The response keeps `Content-Type: application/json` and `Cache-Control: no-store`.
- `GET /health?x=1` returns the same body.
- `/health/` and `/healthz` still do not return the health body.
- POST, PUT and DELETE on `/health` keep their status codes (400, 400, 404).
- `GET /version` is unchanged.
- The health tests are updated for the new body and pass with `npm run test:factory`; `npm run typecheck` passes.

## Risks and rollback
- Low risk: a one-line response change in an unauthenticated route. The version is already public through `/version`, so nothing new is exposed.
- Consumers that compare the `/health` body byte for byte will break; consumers that parse the JSON are unaffected. No such consumer is known in this repository.
- Rollback is a revert of the PR; there is no data or config change. The change looks to fit the medium tier, not higher.

## Assumptions
- Key order is `status` then `version`, as the ticket writes it.
- "The constant that part 1 added" is `VERSION` in `shared/constants.ts`.

## Open questions
None
