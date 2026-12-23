# Add a POST /api/checksum endpoint (issue-143, #143, KAN-14)

## Problem
A person who uploads a paste from a script cannot check that the text arrived unchanged, because the worker has no endpoint that gives a checksum of a text.

## Goals
- `POST /api/checksum` answers with the SHA-256 of the raw request body.
- Bodies over 1 MiB (1048576 bytes) are refused.
- The request body is neither stored nor logged.

## Non-goals
- Any frontend change.
- Sign-in changes.
- Documentation pages.
- Stored data.

## Design
The change is in the worker only.

- **Routing.** In `handleNormalRequest` (`worker/index.ts`), match method `POST` and pathname exactly `/api/checksum` before the generic `POST` branch, which would otherwise treat the request as a paste upload.
- **Input.** The raw body bytes are hashed as received. `Content-Type` is ignored, and nothing is decoded or parsed. A request with no body counts as zero bytes.
- **Size limit.** The limit is a fixed 1048576 bytes; exactly that size is accepted. The body is read as a stream while counting bytes, and as soon as the count exceeds the limit the reader is cancelled and reading stops, so a large body is never held in memory. The limit does not depend on the `Content-Length` header being present or correct.
- **Success.** Status `200`, body `{"sha256":"<64 lower-case hex characters>"}`, computed with the Workers Web Crypto API (`crypto.subtle.digest`). Headers follow the other JSON endpoints: `Content-Type: application/json`, `Cache-Control: no-store`, and the existing CORS header.
- **Refusal.** Too large a body throws `WorkerError(413, ...)`, which gives the existing plain-text error format `Error 413: ...` with the CORS header.
- **Other methods.** No new handling. `GET /api/checksum` falls through to the existing paste lookup, which answers without a checksum.
- No new dependency, binding, variable or configuration change.

## Alternatives
- `request.arrayBuffer()` followed by a length check. Rejected: it buffers the whole body, up to the platform's request cap, before refusing it.
- Trust `Content-Length` alone. Rejected: the header can be absent on a streamed request.
- Compute the checksum on upload and return it with the paste. Rejected: the ticket asks for a separate endpoint that stores nothing.

## Acceptance criteria
1. `POST /api/checksum` with the body `abc` answers `200` with the JSON body `{"sha256":"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"}`.
2. `POST /api/checksum` with an empty body answers `200` with `sha256` equal to `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`.
3. `POST /api/checksum` with a body of 1048577 bytes is answered with `413`.
4. `POST /api/checksum` with a body of exactly 1048576 bytes answers `200`.
5. `GET /api/checksum` does not return a checksum: it answers `404`.
6. `POST /api/checksum` with a streamed body over 1048576 bytes and no `Content-Length` header is answered with `413`.
7. `POST /api/checksum` with bytes that are not valid UTF-8 answers with the SHA-256 of exactly those bytes.
8. Tests cover criteria 1 to 7 and pass in `npm run test:factory`.

## Risks and rollback
- **Public endpoint.** Anyone can call it, including on a deployment with `BASIC_AUTH` set. It reads at most about 1 MiB, hashes it and reads or writes no stored data, so the exposure is limited to request and CPU usage.
- **CPU time.** Hashing 1 MiB with the native Web Crypto API is expected to be small, but it has not been measured here.
- **Routing.** Only the exact path with `POST` changes. Uploads to `/` and the `/mpu/*` routes are unaffected.
- **Rollback.** Revert the commit. There is no data or configuration to undo.

## Assumptions
- The endpoint needs no authentication, even where `BASIC_AUTH` protects uploads, because the ticket puts sign-in out of scope and nothing is stored.
- "Nothing is logged" means the endpoint adds no log line and the body is never logged. An unexpected failure, such as a client aborting mid-body, still reaches the existing generic error handler, which logs the error stack without the body. The platform's request logging (`observability` in `wrangler.toml`) is unchanged.
- The path match is exact: `/api/checksum/` with a trailing slash is not this endpoint.

## Open questions
None
