# Return the expiry time on paste reads

## Why
Clients reading a paste with `GET /<name>` had to make a second request to the metadata endpoint to learn when the paste expires. Browsers could not see the expiry at all on a cross-origin read.

## What changed
- `GET` and `HEAD` of an existing paste now return an `X-Paste-Expires` header. Its value is the expiry time in ISO 8601 UTC, the same as `expireAt` in the metadata endpoint.
- The header is added to `Access-Control-Expose-Headers`, so cross-origin browser reads can see it.
- A small helper, `expireAtIso`, in the storage module is shared by the read handler and the metadata response, so both use one format.
- `doc/api.md` describes the header.
- New tests are in `worker/test/expireHeader.spec.ts`.

## How verified
- `npm run test:factory` and `npm run typecheck` both passed (exit 0).
- New tests cover these cases: GET value equals `expireAt`; HEAD returns the same value; the header is in the CORS expose list; a missing paste returns 404 with no header; existing headers (Content-Disposition, highlight language, ETag) are unchanged; a 304 response has no header.
- A code review and a security review were done, and the pre-done checkpoint was approved.
- Not verified: behaviour on a deployed environment, and responses cached before deploy.

## Risk and rollback
- Low risk: one additive response header, with no storage change and no extra storage read.
- The expiry is already public through the metadata endpoint, so nothing new is exposed.
- Responses cached before deploy lack the header until they refresh.
- Rollback: revert the commit.

## Out of scope
- Changing how expiry is stored or computed.
- Adding the header to the `/a/`, `/d/`, `/h/`, `/m/` or `/u/` roles, or to the 304 response.
- Changing 404 behaviour for missing or expired pastes.
