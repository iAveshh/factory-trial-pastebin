# Add a GET /ping endpoint

## Why
A load balancer needs a plain-text answer it can compare with a fixed string, and `/health` returns JSON, which is awkward for that comparison.

## What changed
Added a `GET /ping` route in `worker/index.ts`, directly after the `/version` route. It returns 200 with the body `pong`, `Content-Type: text/plain;charset=UTF-8` and `Cache-Control: no-store`. Only the pathname is matched, so `/ping?x=1` gets the same response. A new test file, `worker/test/ping.spec.ts`, covers the endpoint.

## How verified
- The factory test command passed: 38 test files and 301 tests, including three new tests in `ping.spec.ts`. They check the status, body and both headers, the query-string case, and that `/health` and `/version` are unchanged.
- Lint and the TypeScript check passed.
- Code review against the spec found no open findings. The security review (scan performed) found no issues.
- Not verified: behaviour on a deployed Worker behind a real load balancer. There was no manual check.

## Risk and rollback
Low risk: one additive read-only route that touches no storage and changes no dependency or config. A paste whose key is `ping` is no longer reachable by GET, an accepted trade-off as with `/health` and `/version`. Roll back by reverting the commit.

## Out of scope
Any change to `/health` or `/version`, HEAD support, and a trailing-slash `/ping/` variant.
