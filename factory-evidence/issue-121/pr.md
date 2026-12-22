# Add a POST /api/line-count endpoint (issue-121)

## Why

People who script against the pastebin want to know how many lines a text has before sending it, and no endpoint says so.

## What changed

Planned: a new `POST /api/line-count` route on the worker. It reads the body with a 1 MiB cap (413 above it), counts lines by `\n` (a final `\n` adds no line, an empty body is 0, `\r` is not counted apart) and answers `200` with `{"lines":N}`. Nothing is stored or logged. New handler file, one branch in `worker/index.ts`, and a new test file.

## How verified

Not built yet. The plan is worker tests for each acceptance criterion (including the size limit, `\r\n`, no storage) run with `npm run test:factory`.

## Risk and rollback

Low: one new route and tests. The exact path `/api/line-count` becomes reserved for the endpoint. Roll back by reverting the commit; there is no stored data.

## Out of scope

The frontend, sign-in, documentation pages and any stored data.
