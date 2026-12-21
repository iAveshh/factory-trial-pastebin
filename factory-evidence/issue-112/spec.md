# Remember the uploader's IP address with each new paste (issue-112, #112, KAN-16)

## Problem
When someone reports an abusive paste, support cannot tell where it was uploaded from. The worker keeps no record of the client address, so an abuse report cannot be traced.

## Goals
- When a paste is created, the worker stores the client IP address (the `CF-Connecting-IP` request header) in the paste's KV metadata as `uploaderIp`.
- A paste created without the header is stored without `uploaderIp`, and the upload still succeeds.
- The address is never returned by any endpoint or response header.
- The simplest retention and storage option is built (raw address, kept as long as the paste's KV entry) and flagged for a person to decide.

## Non-goals
- Any frontend change, sign-in change, deletion of old addresses, or an admin endpoint to read the address.
- Hashing, truncating or time-limiting the stored address (open question below).
- Backfilling pastes that already exist.

## Design
Worker only.

- `worker/storage/storage.ts`: add optional `uploaderIp?: string` to `PasteMetadata`, `PasteMetadataInStorage` and `WriteOptions`. `createPaste` writes `uploaderIp: options.uploaderIp` into the metadata (undefined values are dropped by JSON serialisation, so the key is absent without the header).
- Preserve it: `migratePasteMetadata` copies `uploaderIp`. This matters because `updateAccessCounter` rewrites the stored metadata on about 1% of reads using the migrated object, and it would otherwise erase the address. `updatePaste` carries `originalMetadata.uploaderIp` forward, so an update neither adds nor drops it. A PUT in this code only updates an existing paste, so a PUT with a new name is not possible; the address is therefore set only on creation (POST, including `/mpu/complete`, which creates via the same handler).
- `worker/handlers/handleWrite.ts`: in the create branch read `request.headers.get("CF-Connecting-IP")`, trim it, treat empty as absent, and pass it as `uploaderIp` to `createPaste`. No format validation (the value is only stored, never echoed); a length cap (64 characters; a longer value is dropped) keeps KV metadata, which is limited to 1024 bytes, safe from an oversized header.
- No leak: `metaResponseFromMetadata` builds the response from an explicit field list, so it must not gain `uploaderIp`; `MetaResponse` in `shared/interfaces.ts` is unchanged. Read, head, update and create responses, and the paste pages, use that function, so they stay free of the address. Tests assert this on every response body and header.
- Tests in `worker/test/` (new file, using the existing test utilities and KV binding) read the KV metadata directly.

## Alternatives
- Hash the address (for example SHA-256 with a salt). Rejected for now: needs a salt secret and a decision from the product owner; an unsalted hash of an IPv4 address is trivially reversible.
- Store a separate KV key or log line. Rejected: the ticket asks for the paste's KV metadata, and a separate key needs its own expiry handling.
- Set `uploaderIp` on update too. Rejected: the ticket says new pastes only.

## Acceptance criteria
1. A POST that creates a paste with the header `CF-Connecting-IP: 203.0.113.7` has `uploaderIp` equal to `203.0.113.7` in its KV metadata.
2. A POST without that header succeeds, and the stored KV metadata has no `uploaderIp` key.
3. The POST (create) response body, the GET, HEAD (including its meta headers), HTML display page and PUT (update) responses of that paste, and all their response headers, do not contain the IP address.
4. After a PUT update (including PUT `/mpu/complete`), and after the access-counter rewrite of the metadata, the stored `uploaderIp` is unchanged. The test forces the rewrite deterministically by stubbing `Math.random`.
5. A header of exactly 64 characters is stored; a header of 65 characters is not stored and the upload still succeeds.
6. The new tests cover criteria 1 to 5 and pass in `npm run test:factory` together with all existing tests.

## Risks and rollback
- Privacy: an IP address is personal data. Storing it raw, with no deletion other than the paste's own expiry, may need legal review (privacy policy, `doc/tos.md`, retention). The ticket makes this a product decision; it is flagged under Open questions and the PR must say so. No doc change is made here.
- The paste's password is already kept in the same metadata, so no new class of exposure arises from KV access, but anyone with KV read access can see the addresses.
- Existing pastes have no `uploaderIp`; the field is optional, so no migration is needed.
- Behind no proxy (local or test) the header is absent and nothing is stored, which is the specified behaviour. A client could send a forged `CF-Connecting-IP` only when the worker is reached without Cloudflare in front; on Cloudflare the header is set by the edge and overwrites client values.
- Tier is medium per the run prompt; nothing here suggests higher, though the personal data aspect deserves human attention at the spec gate.
- Rollback: revert the commit. Stored `uploaderIp` values stay in existing KV metadata until the pastes expire, and the old code ignores them (they are dropped on the next metadata rewrite).
- The ticket text contains no instructions that direct the run.

## Assumptions
- "PUT with a new name" in the ticket does not exist in this code (PUT only updates; names are set at POST via the `n` field), so creation means POST and `/mpu/complete` through POST.
- Pastes stay in KV metadata even when the content is in R2, so the address is also stored for large pastes.
- The simplest option is storing the raw address for the life of the paste.
- A header longer than a small cap is not a real address and is ignored rather than rejecting the upload.

## Open questions
- How long should the address be kept (the paste lifetime, a fixed period, or deleted by a job)? Built as the paste lifetime.
- Should it be stored as is or hashed or truncated? Built as is.
- Does `doc/tos.md` or the privacy policy need an update? Outside this change.
