# Add a GET /ping endpoint (issue-62)

## Why
A load balancer needs a plain-text answer it can compare with a fixed string, and `/health` returns JSON.

## What changed
Planned: a `GET /ping` route directly after `/version` in `worker/index.ts`. It returns 200 with `pong`, `Content-Type: text/plain;charset=UTF-8` and `Cache-Control: no-store`, and ignores the query string. A new test covers it.

## How verified
Not built yet. The plan is a new worker test for the endpoint, plus the existing suite.

## Risk and rollback
Low risk: one additive route. Roll back by reverting the commit.

## Out of scope
Any change to `/health` or `/version`.
