# Store the last reader's IP address with the paste (issue-117)

## Why

Support needs to see where a paste is read from when an abuse report arrives. The paste metadata holds no reader information today.

## What changed

Planned: on each successful content read, the worker stores the `CF-Connecting-IP` header value as `lastReaderIp` in the paste's KV metadata, in a background write that does not affect the response. The field is kept across paste updates and the access-counter write, and is never returned by any endpoint or header. New tests cover the stored value, a missing header, a missing or expired paste, and that no response exposes the address.

## How verified

Not built yet. Plan: add vitest tests in `worker/test` and run them with `npm run test:factory`.

## Risk and rollback

The raw address is kept as personal data, as the ticket decides, and is never exposed. KV write volume rises slightly for new addresses. Revert the change to roll back; stored values then stay unused until the pastes expire.

## Out of scope

Frontend, sign-in, policy or privacy text, deleting old addresses, hashing, and an admin endpoint to read the address.
