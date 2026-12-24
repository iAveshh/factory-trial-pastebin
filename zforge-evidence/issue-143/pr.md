# feat: add a POST /api/checksum endpoint

## Why
A person who uploads a paste from a script cannot check that the text arrived unchanged, because no endpoint gives a checksum of a text.

## What changed
The worker now has `POST /api/checksum`. It answers 200 with `{"sha256":"<64 lower-case hex characters>"}`, the SHA-256 of the raw request body. An empty body is hashed as zero bytes.

A body over 1 MiB (1048576 bytes) is refused with 413. The bytes are counted while reading, so the limit also holds when `Content-Length` is missing or wrong.

The endpoint stores nothing, adds no log line and needs no sign-in. The handler is in `worker/handlers/handleChecksum.ts`, with one new route in `worker/index.ts`.

One side effect: a paste upload sent to exactly `/api/checksum` used to create a paste, and now returns a checksum. Uploads to `/` are unchanged.

## How verified
`npm run test:factory` passed on the branch with the base branch merged in: 346 tests in 41 files, 8 of them new. `npm run check:factory` (eslint and tsc) passed. The change also had a code review and a manual security review, with no blocking finding.

The tests named below are in `worker/test/checksum.spec.ts`.

- AC1: `worker/test/checksum.spec.ts`, "POST /api/checksum answers 200 with the SHA-256 of the body as no-store JSON" - passed
- AC2: `worker/test/checksum.spec.ts`, "POST /api/checksum hashes zero bytes for an empty or absent body" - passed
- AC3: `worker/test/checksum.spec.ts`, "POST /api/checksum refuses a body of 1048577 bytes with 413" - passed
- AC4: `worker/test/checksum.spec.ts`, "POST /api/checksum accepts a body of exactly 1048576 bytes" - passed
- AC5: `worker/test/checksum.spec.ts`, "GET /api/checksum answers 404 without a checksum" - passed
- AC6: `worker/test/checksum.spec.ts`, "POST /api/checksum stops reading a streamed body without Content-Length at the limit" - passed
- AC7: `worker/test/checksum.spec.ts`, "POST /api/checksum hashes bytes that are not valid UTF-8 as they are" - passed
- AC8: `npm run test:factory`, which runs the tests for AC1 to AC7 - passed

Not verified: the endpoint on a deployed worker, the CPU time of hashing 1 MiB, and a client that aborts mid-body.

## Risk and rollback
Anyone can call the endpoint, also on a deployment where uploads need a password. It cannot reach stored pastes, so the exposure is request and CPU time, up to about 1 MiB of hashing per request. It has no rate limit of its own.

To roll back, revert the commit. There is no data or configuration to undo.

## Out of scope
The frontend, sign-in, documentation pages and any stored data.

## Project template

### What changed
A new `POST /api/checksum` endpoint returns the SHA-256 of the request body and refuses bodies over 1 MiB.

### How to test
Run `npm run test:factory`.

- [x] The tests cover the change
