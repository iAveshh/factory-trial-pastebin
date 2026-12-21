# Remember the uploader's IP address with each new paste

## Why
Support cannot trace an abuse report to the place a paste was uploaded from. Keeping the client address with the paste makes that possible.

## What changed
When a paste is created (POST, including multipart `/mpu/complete`), the worker reads the `CF-Connecting-IP` header, trims it and stores it as `uploaderIp` in the paste's KV metadata. A missing, blank or over-64-character value is not stored and the upload still succeeds. The value is carried through PUT updates and the access-counter metadata rewrite. It is not added to any response: `metaResponseFromMetadata` and `MetaResponse` are unchanged. Changes are in `worker/handlers/handleWrite.ts` and `worker/storage/storage.ts`, with new tests in `worker/test/uploaderIp.spec.ts`.

## How verified
`npm run test:factory && npm run check:factory` ran after the build and exited 0 (347 tests in 41 files passed, check passed). The factory formats the change's files.
- AC1: worker/test/uploaderIp.spec.ts, "stores the address of the uploader" - passed
- AC2: worker/test/uploaderIp.spec.ts, "stores nothing without the header" - passed
- AC3: worker/test/uploaderIp.spec.ts, "uploader IP is never returned: in any response" - passed
- AC4: worker/test/uploaderIp.spec.ts, "through a PUT update", "through a multipart PUT update", "through an access counter rewrite" - passed
- AC5: worker/test/uploaderIp.spec.ts, "stores 64 characters and skips 65" - passed
- AC6: `npm run test:factory` with all existing tests - passed

Not verified: behaviour behind real Cloudflare, where the edge sets the header.

## Risk and rollback
Medium tier. The address is personal data stored raw for the life of the paste, and anyone with KV read access can see it. For a person to decide: how long to keep it, whether to hash or truncate it, and whether the terms or privacy text need an update. No doc change is made here. A client can forge the header only when the worker is reached without Cloudflare in front. Rollback is a revert; stored values stay in existing metadata until the pastes expire, and the old code ignores them.

## Out of scope
Frontend changes, sign-in, deleting old addresses, an admin endpoint to read the address, hashing or truncating, and backfilling existing pastes.
