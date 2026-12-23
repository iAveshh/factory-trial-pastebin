# Add a GET /ping endpoint (issue-62, #62)

## Problem
A load balancer needs a plain-text answer it can compare with a fixed string. `/health` returns JSON, which is awkward for that comparison.

## Goals
- `GET /ping` answers with the text `pong`.

## Non-goals
- Any change to `/health` or `/version`.
- HEAD support (an existing TODO in the worker).

## Design
In `handleNormalRequest` in `worker/index.ts`, add a route directly after the `/version` route. When the method is GET and the URL pathname is `/ping`, it returns `new Response("pong", { status: 200, headers: { "Content-Type": "text/plain;charset=UTF-8", "Cache-Control": "no-store" } })`. Only the pathname is compared, so the query string is ignored. A new test `worker/test/ping.spec.ts` follows the pattern of `worker/test/version.spec.ts`. The repository is a Cloudflare Worker service; there is no migration, config or dependency change.

## Alternatives
- Return `pong` from `/health` based on an Accept header: rejected, it changes `/health`, which is out of scope.
- Place the route elsewhere in the handler: rejected, the ticket asks for it directly after `/version`.

## Acceptance criteria
- `GET /ping` returns status 200 with body exactly `pong`.
- The response has `Content-Type: text/plain;charset=UTF-8` and `Cache-Control: no-store`.
- `GET /ping?x=1` returns the same response as `GET /ping`.
- The `/ping` route sits directly after the `/version` route in `worker/index.ts`.
- `/health` and `/version` responses are unchanged and existing tests pass.
- A new test covers the endpoint.

## Risks and rollback
- Low risk: one additive read-only route that touches no storage. A paste whose key is `ping` would no longer be reachable by GET; this is an accepted trade-off, as with `/health` and `/version`.
- Rollback by reverting the commit.
- The tier is medium and the change looks no riskier.

## Assumptions
- Test location and style follow `worker/test/version.spec.ts`.
- Only the exact path `/ping` matches (no trailing slash variant).

## Open questions
None
