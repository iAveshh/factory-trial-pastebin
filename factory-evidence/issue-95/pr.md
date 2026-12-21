# Document GET /ping in doc/api.md

## Why

The ticket asked for `GET /ping` to be documented in `doc/api.md`. The file had only a two-line section with no example answer, no status or content type, and no usage guidance.

## What changed

The existing `## GET `/ping`` section of `doc/api.md` was expanded in place: method and path, the query string being ignored, the handler not touching storage, an example answer (200, `Content-Type: text/plain;charset=UTF-8`, `Cache-Control: no-store`, body `pong`) and when to use it (a cheap liveness probe; `/health` when a JSON body with the version is wanted). No other file changed.

## How verified

`npm run test:factory && npm run check:factory` exited 0. The documented values were compared by hand with `worker/index.ts` and `worker/test/ping.spec.ts`. No new test was added: the ticket forbids changes outside `doc/`, and `ping.spec.ts` already pins the documented behaviour. Review and security review found nothing open.

- AC1: manual check of doc/api.md, one `## GET `/ping`` section with method and path in the heading - passed
- AC2: worker/test/ping.spec.ts "GET /ping answers 200 pong with no-store text headers" matches the example - passed
- AC3: worker/test/ping.spec.ts "GET /ping ignores the query string" backs the text; usage guidance checked by reading the section - passed
- AC4: `git diff` shows doc/api.md as the only changed file outside factory evidence - passed
- AC5: `npm run test:factory && npm run check:factory`, exit 0 - passed

## Risk and rollback

Low risk: documentation only, no runtime change. Roll back by reverting the commit. The text can drift from the code later; `ping.spec.ts` is the reference.

## Out of scope

Any code, test or config change; documenting `/health`, `/version` or `/limits` beyond what exists.
