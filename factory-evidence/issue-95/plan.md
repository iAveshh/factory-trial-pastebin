# Plan: document GET /ping in doc/api.md (issue-95)

Tier: medium. Documentation only; the spec forbids changes outside `doc/api.md`. The existing `worker/test/ping.spec.ts` already pins the documented behaviour (status, body, both headers, query string ignored), so no new test is added (spec, "Risks and rollback").

## Task 1: Expand the `## GET `/ping`` section in `doc/api.md`

Covers acceptance criteria 1 to 4.

Files: `doc/api.md` only (the section at the end of the file before `## GET `/limits``, currently two lines).

1. Pin the behaviour first: run `npm run test:factory`. Expected: it passes, including the two `ping.spec.ts` tests, which are the reference for the documented values.
2. Edit the section in place. Keep the heading `## GET `/ping``. Replace the body with:
   - A sentence stating method and path `GET /ping`, that the query string is ignored (`/ping?x=1` answers the same), and that the handler does not touch storage.
   - The answer: status `200`, body `pong`, `Content-Type: text/plain;charset=UTF-8`, `Cache-Control: no-store`.
   - A fenced `http` example:
     ```
     HTTP/1.1 200 OK
     Content-Type: text/plain;charset=UTF-8
     Cache-Control: no-store

     pong
     ```
   - A "when to use" sentence: a cheap liveness probe for load balancers or uptime monitors that compare a fixed string; use `/health` (plain text, no link) when a JSON body with the version is wanted.
3. Do not add a second `/ping` section and do not touch the other sections (`grep` the file with the Grep tool for `/ping` headings: exactly one `## GET `/ping`` heading).
4. Check the diff with `git diff --stat`: only `doc/api.md` changed (plus factory evidence).
5. Run `npm run check:factory`. Expected: passes.
6. Commit message: `KAN-14 Document GET /ping in doc/api.md`.

## Task 2: Final verification

Covers acceptance criterion 5.

1. Run `npm run test:factory`. Expected: all worker tests pass, `ping.spec.ts` included, same result as before the edit.
2. Compare the example in the doc line by line with the assertions in `worker/test/ping.spec.ts` and the handler in `worker/index.ts` (status 200, body `pong`, the two header values).

No formatting step: the factory formats the change's files after the build.

## Criteria map

| Criterion | Task |
| --- | --- |
| 1 one section, method and path in heading | 1 (steps 2, 3) |
| 2 example answer matches the test | 1 (step 2), 2 (step 2) |
| 3 query string ignored, when to use | 1 (step 2) |
| 4 only `doc/api.md` changed | 1 (step 4) |
| 5 existing tests pass | 1 (step 1), 2 (step 1) |
