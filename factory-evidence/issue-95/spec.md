# Document the ping endpoint in doc/api.md (issue-95, #95, KAN-14)

## Problem

The ticket says `doc/api.md` does not mention `GET /ping`. The file on this branch already has a two-line `## GET `/ping`` section near the end. It gives the body (`pong`) and `Cache-Control: no-store`. It has no example answer, no status code or `Content-Type`, no note that the query string is ignored, and little guidance on when to use the endpoint. The ticket's acceptance criterion (a "Ping" section with method, path and an example answer matching the worker) is therefore only partly met.

## Goals

- Expand the existing `/ping` section of `doc/api.md` so it states the method, the path, what the worker returns and when to use it.
- Include an example answer (status line and headers, body `pong`) that matches what `worker/index.ts` returns.

## Non-goals

- Any code change (worker, frontend, tests, config), as the ticket says.
- Adding a second `/ping` section; the existing one is edited in place.
- Documenting `/health`, `/version` or `/limits` beyond what is already there.

## Design

Edit only the `## GET `/ping`` section of `doc/api.md`. Keep its heading in the same style as its neighbours (`GET `/limits``), so existing anchors still work. The section will say:

- Method and path: `GET /ping`. The query string is ignored (`/ping?x=1` answers the same).
- Answer: status `200`, body `pong`, `Content-Type: text/plain;charset=UTF-8`, `Cache-Control: no-store`. These match `worker/index.ts` and `worker/test/ping.spec.ts`.
- An example in a fenced block showing the response headers and body.
- When to use it: a cheap liveness probe for load balancers or uptime monitors that compare a fixed string. The handler does not touch storage. Use `/health` (not documented here) when a JSON body with the version is wanted; mention it as plain text, without a link.

The example uses only values from the code, not copied from the ticket.

## Alternatives

- Add a new section titled "Ping" and leave the old one: this leaves two sections for one endpoint. Rejected.
- Rename the heading to just "Ping": it would break the style of the other headings, which use the method and path. The heading keeps `GET `/ping``, which still reads as the "Ping" section the ticket asks for.

## Acceptance criteria

1. `doc/api.md` has exactly one section for `GET /ping`, with the method and the path in its heading.
2. The section shows an example answer with status `200`, `Content-Type: text/plain;charset=UTF-8`, `Cache-Control: no-store` and body `pong`, matching the assertions in `worker/test/ping.spec.ts`.
3. The section says that the query string is ignored and when to use the endpoint.
4. The only changed file outside the factory evidence is `doc/api.md`; no file outside `doc/` changes.
5. The existing worker tests, including `worker/test/ping.spec.ts`, still pass.

## Risks and rollback

- Low risk: documentation only. Rollback is a revert of the commit.
- The project instructions ask for a test with every change, but the ticket forbids changes outside `doc/`. The ticket wins: the existing `ping.spec.ts` already pins the documented behaviour, and the build adds no test.
- The ticket text asked for nothing outside its scope (no secrets, no gate changes). The doc can drift from the code later; the existing test is the reference.

## Assumptions

- The existing `/ping` section satisfies "describe `/ping`" only in part, so the work is an expansion, not a new section.
- "Ping section" means the section for `/ping`; the heading style of the neighbours is kept.
- The Jira id KAN-14 comes from the ticket's Jira field.

## Open questions

None.
