# Refuse expirations shorter than 60 seconds

## Why
Cloudflare KV refuses a time-to-live under 60 seconds. An upload with `e=0` or `e=30s` used to be silently extended or fail later. It now gets a clear error at upload time.

## What changed
- `worker/handlers/handleWrite.ts`: a named constant `MIN_EXPIRATION_SECONDS = 60` and a guard that throws a 400 with `expiration must be at least 60 seconds`. The guard runs after parsing and before the maximum clipping.
- `worker/test/uploadOptions.spec.ts`: new tests for refused values (30s, 0, 59, 0.5m), accepted values (60, 1m) and a PUT with a short expiration.
- The shared write path is used, so PUT updates are refused too. `parseExpiration` is unchanged.

## How verified
- `npm run test:factory && npm run typecheck` ran in the workflow and exited 0.
- Existing tests for the default expiration and for clipping `100d` to the maximum still pass.
- A code review and a security review found no issues (review.md, security.md). A reviewer checkpoint approved the change.
- Not verified: behaviour against a live Cloudflare deployment.

## Risk and rollback
Clients that sent expirations under 60 seconds now get a 400 instead of a silent extension. This is the requested behaviour change. The change is confined to one handler. To roll back, revert the commit.

## Out of scope
- Changing the default or maximum expiration.
- Changing the maximum clipping.
- Changing `PASTE_EXPIRE_SPECIFIED_MIN` in storage.
