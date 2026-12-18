# Send the service version in the /health response

## Why
Callers of `GET /health` could not tell which version of the service answered. The version is already public through `/version`, so the health body can carry it too.

## What changed
- `worker/index.ts`: the `/health` branch now returns `JSON.stringify({ status: "ok", version: VERSION })`, using the existing `VERSION` constant from `shared/constants.ts`. With `VERSION = "1.0.0"` the body is `{"status":"ok","version":"1.0.0"}`. Status 200 and the `Content-Type` and `Cache-Control` headers are unchanged.
- `worker/test/health.spec.ts`: the expected body is built from the imported `VERSION` and checked as an exact string in the three tests that compared against the old body.

## How verified
- `npm run test:factory` and `npm run check:factory` ran after the build and exited 0.
- The tests check the exact body, both headers, `/health?x=1`, and that `/health/` and `/healthz` do not return the health body.
- Diff review and a security review found no open issues.
- Not verified: a deployed worker, and any external consumer of the `/health` body.

## Risk and rollback
Low risk: a one-line change on an unauthenticated route that exposes nothing new. A consumer that compares the body byte for byte would break; consumers that parse the JSON are unaffected. Rollback is a revert of the PR, with no data or config change.

## Out of scope
Any other route, including `/version`. Status codes, headers and routing of `/health`. Defining or changing the version constant.
