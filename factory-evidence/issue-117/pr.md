# Store the last reader's IP address with the paste

## Why

Support needs to see where a paste is read from when an abuse report arrives. The paste metadata held no reader information beyond a sampled access counter.

## What changed

On each successful content read, the worker stores the `CF-Connecting-IP` header value (trimmed) as `lastReaderIp` in the paste's KV metadata. It does this in a background write that does not affect the response. The write is skipped when the address is unchanged. It is also skipped when the paste was modified or deleted after the read. It shares one put with the existing 1% access-counter write. Reads of missing, expired or R2-missing pastes store nothing. Metadata-only requests do not record. `lastReaderIp` is kept across paste updates and the counter write. No response body or header contains it. The change is in `worker/storage/storage.ts` and `worker/handlers/handleRead.ts`, with new tests in `worker/test/readerIp.spec.ts`.

## How verified

`npm run test:factory && npm run check:factory` ran after the build and exited 0. I also reviewed the diff and ran a security review (see review.md and security.md). The pre-done checkpoint is APPROVE.

- AC1: worker/test/readerIp.spec.ts "records the reader IP and replaces it on the next read" - passed
- AC2: worker/test/readerIp.spec.ts "records the reader IP and replaces it on the next read" - passed
- AC3: worker/test/readerIp.spec.ts "a read without a usable header keeps the stored IP" - passed
- AC4: worker/test/readerIp.spec.ts "a missing paste stores nothing" - passed
- AC5: worker/test/readerIp.spec.ts "an expired paste is deleted and stores no IP" - passed
- AC6: worker/test/readerIp.spec.ts "the IP is not in any response" and "meta response has no IP" - passed
- AC7: worker/test/readerIp.spec.ts "no write-back after the paste was changed meanwhile" and "no write-back after the paste was deleted meanwhile" - passed
- AC8: worker/test/readerIp.spec.ts "lastReaderIp survives an update" and "lastReaderIp survives the counter write" - passed
- AC9: the new tests run in `npm run test:factory` with the existing tests - passed

Not verified: behavior on real Cloudflare KV, such as the race window and the 60-second minimum expiration.

## Risk and rollback

The raw address is personal data kept for the paste's lifetime, as the ticket decides, and nothing returns it. KV writes rise for readers with new addresses. A small race remains between the re-check and the put, because KV has no compare-and-set. Reads served from the CDN cache are not recorded. Revert the change to roll back. Stored values then stay unused until the pastes expire.

## Out of scope

Frontend, sign-in, policy or privacy text, deleting old addresses, hashing, and an admin endpoint to read the address.
