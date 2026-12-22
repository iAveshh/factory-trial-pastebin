# Add a POST /api/byte-count endpoint (issue-128, #128, KAN-14)

## Problem

People who write scripts against the pastebin want to know how many bytes a text has before they send it. The worker has no endpoint that says so.

## Goals

- `POST /api/byte-count` on the worker answers with the length, in bytes, of the raw request body.
- A body over 1 MiB (1048576 bytes) is refused.
- Nothing is stored and nothing is logged.

## Non-goals

- No frontend change.
- No sign-in or authentication for this endpoint, and no change to authentication elsewhere.
- No documentation pages.
- No stored data.

## Design

In `worker/index.ts`, `handleNormalRequest` gets one more branch for `POST` with the exact path `/api/byte-count`. It comes before the generic `POST` branch, which creates pastes.

- Count the bytes by reading the request body stream chunk by chunk and adding up the chunk lengths. The chunks are not kept and the text is not decoded.
- A missing body counts as 0.
- As soon as the total passes 1048576, stop reading, cancel the reader and throw `WorkerError(413, ...)`. The existing error handling turns it into a `413` text response with the CORS header. A body of exactly 1048576 bytes is accepted.
- The limit is judged on the bytes actually read, not on the `Content-Length` header, so chunked uploads are covered.
- Success is `200` with the body `{"bytes":<number>}` and the headers the other JSON endpoints use (`Content-Type: application/json`, `Cache-Control: no-store`). The existing wrapper adds `Access-Control-Allow-Origin: *`.
- The query string and the request's `Content-Type` are ignored. The body is counted as sent, so a form or multipart body is counted with its encoding.
- Other methods on the path keep today's behaviour. `GET` goes to the paste lookup, which does not return a byte count.
- The input check the repository asks of every handler is the size limit: any bytes are valid input, so there is no `400` case.

Tests go in a new file, `worker/test/byteCount.spec.ts`, in the style of the existing worker tests. Besides the acceptance criteria, one test sends an oversized streamed body without a `Content-Length`. The `GET` test checks for the `404` the paste lookup gives.

## Alternatives

- Read the whole body with `request.arrayBuffer()` and take its length. Shorter, but it holds an oversized body in memory before refusing it. Not chosen.
- Trust `Content-Length`. It can be absent, so it cannot give the answer or enforce the limit alone. Not chosen.
- Count in the client script. That needs no server change, but the ticket asks for an endpoint.

## Acceptance criteria

1. `POST /api/byte-count` with the body `a b` answers `200` with `{"bytes":3}`.
2. `POST /api/byte-count` with the UTF-8 body `é` answers `200` with `{"bytes":2}`.
3. `POST /api/byte-count` with an empty body answers `200` with `{"bytes":0}`.
4. `POST /api/byte-count` with a body of exactly 1048576 bytes answers `200` with `{"bytes":1048576}`.
5. `POST /api/byte-count` with a body of 1048577 bytes answers `413`.
6. A `GET` of `/api/byte-count` does not return a byte count.
7. Tests cover the cases above and pass in `npm run test:factory`.

## Risks and rollback

- The endpoint is open to anyone, including on deployments that require sign-in for uploads. It stores nothing and returns only a length, and each request reads at most slightly over 1 MiB before it is refused. No rate limit is added.
- The new branch sits before paste creation. Only the exact path `/api/byte-count` is taken, so `POST /` and the other paste routes are unchanged.
- The change touches no path of the high-risk tier; medium stays.
- Rollback: revert the pull request. There is no data or configuration to undo.

## Assumptions

- "Nothing is logged" means the endpoint's code writes no log lines. The platform's request logging, which `wrangler.toml` enables, is left as it is. The worker's existing handler for unexpected errors still logs the error stack, which does not include the body.
- "Raw request body" means the bytes as the worker receives them.
- "UTF-8" describes what callers send. The body is not validated as UTF-8.
- A path with a trailing slash (`/api/byte-count/`) is not this endpoint.

## Open questions

None
