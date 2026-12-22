# feat: add a POST /api/byte-count endpoint

## Why

People who script against the pastebin want to know how many bytes a text has before they send it, and no endpoint says so.

## What changed

Planned, not built yet:

- `POST /api/byte-count` on the worker answers `200` with the length of the raw request body in bytes.
- A body over 1048576 bytes is refused with `413`.
- Nothing is stored and the endpoint writes no log lines.

## How verified

Not built yet. The plan is to add worker tests for a short ASCII body, a multi-byte character, an empty body, the exact size limit, one byte over it and a `GET` of the path, then run `npm run test:factory` and `npm run check:factory`.

## Risk and rollback

The endpoint needs no sign-in and has no rate limit. It stores nothing. Rollback is a revert of the pull request.

## Out of scope

The frontend, sign-in, documentation pages and any stored data.
