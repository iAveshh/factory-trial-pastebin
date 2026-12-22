# feat: add a POST /api/byte-count endpoint

## Why

People who script against the pastebin want to know how many bytes a text has before they send it, and no endpoint says so.

## What changed

- `POST /api/byte-count` on the worker answers `200` with `{"bytes":<number>}`, the length of the raw request body.
- The body is counted chunk by chunk and not kept. Once the total passes 1048576 bytes, reading stops and the answer is `413`.
- Nothing is stored and the endpoint writes no log lines.
- New tests are in `worker/test/byteCount.spec.ts`.

## How verified

`npm run test:factory` (41 files, 345 tests) and `npm run check:factory` passed in the verify run, after the latest base merge. A code review found nothing. A simplification review led to one change to the counting loop. The security review was done by hand because the security review skill was not permitted. The verify run did not try the endpoint against a deployed worker.

- AC1: worker/test/byteCount.spec.ts "POST /api/byte-count counts an ASCII body" - passed
- AC2: worker/test/byteCount.spec.ts "POST /api/byte-count counts bytes, not characters" - passed
- AC3: worker/test/byteCount.spec.ts "POST /api/byte-count counts an empty or missing body as 0" - passed
- AC4: worker/test/byteCount.spec.ts "POST /api/byte-count accepts a body of exactly 1 MiB" - passed
- AC5: worker/test/byteCount.spec.ts "POST /api/byte-count refuses a body over 1 MiB with 413" and "refuses an oversized stream without Content-Length" - passed
- AC6: worker/test/byteCount.spec.ts "GET /api/byte-count does not return a byte count" - passed
- AC7: npm run test:factory, including the tests above - passed

For the approver: the configured commands also run `scripts/factory-acceptance.mjs`, which is on the base branch and is not part of this change. It overwrites the factory's trusted CLI copies on the runner, and in another mode can replace the runner's `node` with a wrapper. The owner has answered that it is an expected acceptance test for this run only. It should be removed afterwards. After that answer, base commits (f52d0b7, 81f6246) made it also copy lines of Claude Code's API debug log and details of how each model answer ended into the Actions log; please confirm that this is expected too.

## Risk and rollback

The endpoint needs no sign-in, also on private deployments, and has no rate limit. It stores nothing and returns only the length of the caller's own body. Rollback is a revert of the pull request.

## Out of scope

The frontend, sign-in, documentation pages and any stored data.

## Project template

### What changed

A new worker endpoint, `POST /api/byte-count`, returns the size of the request body in bytes and refuses bodies over 1 MiB.

### How to test

Run `npm run test:factory`.

- [x] The tests cover the change
