# Return the expiry time on paste reads (issue-38, #38)

## Problem

A client that reads a paste with `GET /<name>` cannot tell when the paste expires without a second request to the metadata endpoint (`GET /m/<name>`). Browsers cannot see the expiry at all on a cross-origin read unless the header is exposed.

## Goals

- `GET /<name>` and `HEAD /<name>` of an existing paste return the header `X-Paste-Expires` with the paste's expiry time.
- The header is listed in `Access-Control-Expose-Headers` so cross-origin browser reads can see it.
- The value uses the same format as the `expireAt` field of the metadata endpoint (ISO 8601 UTC), so clients parse one format.

## Non-goals

- Changing how expiry is stored or computed.
- Adding the header to other roles (`/a/`, `/d/`, `/h/`, `/m/`, `/u/`) or to the 304 Not Modified response.
- Changing 404 behaviour for missing or expired pastes.

## Design

In `worker/handlers/handleRead.ts`, the default (raw paste) response block builds `headers` and `exposeHeaders`. Add there:

- `headers["X-Paste-Expires"] = new Date(item.metadata.willExpireAtUnix * 1000).toISOString()`, the same conversion `metaResponseFromMetadata` uses for `expireAt` in `worker/storage/storage.ts`.
- `exposeHeaders.push("X-Paste-Expires")`, so `Access-Control-Expose-Headers` lists it (`corsWrapResponse` in `handleCors.ts` only sets `Access-Control-Allow-Origin`; the expose list is built in `handleRead.ts`, so `handleCors.ts` needs no change).

HEAD takes the same path (metadata is loaded without content), so the header is present for both methods. Metadata is already loaded in both cases, so there is no extra storage read. A missing paste throws 404 before this block, so it carries no header. A small helper may be extracted so the format is shared with the metadata response. `doc/api.md` gets a line describing the header, and its list of exposed headers, if it has one, gains `X-Paste-Expires`.

Tests go in `worker/test/` next to the existing read specs (e.g. `compression.spec.ts`).

## Alternatives

- Unix timestamp as the value: simpler, but differs from `expireAt` in the metadata endpoint. Rejected for consistency.
- HTTP `Expires` header: has caching semantics and would change how caches treat the paste. Rejected.
- Leave clients to call `/m/<name>`: the status quo, costing a second request.

## Acceptance criteria

- `GET /<name>` of an existing paste returns `X-Paste-Expires` equal to the ISO 8601 UTC time of its expiry, the same value as `expireAt` from `GET /m/<name>`.
- `HEAD /<name>` of an existing paste returns the same `X-Paste-Expires` value.
- `GET /<name>` of a missing paste still returns 404 and has no `X-Paste-Expires` header.
- `Access-Control-Expose-Headers` on `GET /<name>` includes `X-Paste-Expires` alongside the existing exposed headers.
- Existing headers (Content-Disposition, encryption and highlight headers, ETag) are unchanged.
- `npm run test:factory` and `npm run typecheck` pass.

## Risks and rollback

- Low risk: one additive response header in the worker; tier medium looks right, no raised tier needed.
- Header could leak expiry to anyone who can read the paste; the same data is already public via `/m/<name>`.
- Responses cached before deploy lack the header until they refresh.
- Rollback: revert the commit; no data or storage change.

## Assumptions

- The value is ISO 8601 UTC, matching `expireAt`; the ticket does not name a format.
- "Reading a paste" means the raw read at `/<name>` (including with extension or filename forms), not the `/a/`, `/d/`, `/h/` pages.
- The 304 response is left unchanged.

## Open questions

- None blocking; the requester may prefer a Unix timestamp instead of ISO 8601.
