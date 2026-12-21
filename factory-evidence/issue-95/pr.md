# Document the ping endpoint in doc/api.md (issue-95)

## Why

The API reference only has a two-line entry for `GET /ping`. It has no example answer, no `Content-Type` and no guidance on when to use it.

## What changed

Planned: expand the `GET /ping` section of `doc/api.md` with the method, path, an example answer (status, headers, body `pong`), the fact that the query string is ignored, and when to use it.

## How verified

Not built yet. The plan is to compare the documented answer with `worker/index.ts` and `worker/test/ping.spec.ts`, check that only `doc/api.md` changed, and run the existing tests.

## Risk and rollback

Documentation only. Revert the commit to roll back.

## Out of scope

Any code or test change, and docs for other endpoints.
