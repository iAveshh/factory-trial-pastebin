# Record the uploader's IP address with each paste (issue-42, #42)

## Problem

When a paste is reported for abuse there is no way to tell who uploaded it. The paste metadata stored in KV (`PasteMetadata` in `worker/storage/storage.ts`) holds no information about the uploader.

## Goals

- A paste created with `POST` stores the uploader's IP address, taken from the `CF-Connecting-IP` request header, in its stored metadata.
- A paste updated with `PUT` keeps the IP address of the original upload.
- Uploads without a `CF-Connecting-IP` header still succeed.
- The stored IP survives the metadata rewrites that already happen (the 1% access-counter update and `migratePasteMetadata`).

## Non-goals

- An abuse-report form or admin page.
- Backfilling the IP for existing pastes.
- Exposing the IP to clients (API responses, headers, UI).
- Validating or normalising the IP beyond bounding its length.

## Design

- Add an optional `uploaderIp?: string` field to `PasteMetadata` and `PasteMetadataInStorage`. No schema version bump: the field is optional and old records simply lack it.
- `migratePasteMetadata` copies `uploaderIp` through. Without this, `getPaste` followed by `updateAccessCounter` would rewrite the metadata and silently drop the IP.
- `WriteOptions` gets `uploaderIp?: string`. `createPaste` stores it in the new metadata. `updatePaste` ignores the option and sets `uploaderIp: originalMetadata.uploaderIp`, so a PUT can never change it (including by sending its own header).
- In `handlePostOrPut` (`worker/handlers/handleWrite.ts`) read `request.headers.get("CF-Connecting-IP")` and pass it to `createPaste` only on the POST branch. The same code path serves `/mpu/complete`, so multipart uploads that finish via POST record the IP of the completing request. A missing or empty header gives `undefined` and no error.
- Because the header is set by Cloudflare's edge, it is trusted as the client address. As it is only an input to storage, any value is truncated in the handler, before it reaches `createPaste`, to a named constant maximum length (64 characters; the plan names the constant), so a test can assert it, to bound metadata size if the worker is reached without Cloudflare in front, such as in local dev.
- `metaResponseFromMetadata` is deliberately not changed, so the IP is not returned by the API. This must hold for the POST/PUT response bodies, which are built from it.
- Tests go in the existing worker test setup (run with `npm run test:factory`): storage-level tests for create/update/migrate, and handler-level tests for POST with and without the header and for PUT keeping the original IP.

## Alternatives

- Store the IP in R2/KV custom metadata or a separate KV key: rejected, it adds a second write and a second lookup for no benefit, since the paste metadata already lives next to the paste.
- Hash the IP before storing: rejected for now, because tracing abuse needs the actual address. Raised as an open question given the privacy implications.
- Update the IP on every PUT (last uploader): rejected, the ticket asks for the original uploader.

## Acceptance criteria

- POST / with `CF-Connecting-IP: 203.0.113.7` stores `uploaderIp` `203.0.113.7` in the paste's KV metadata.
- A PUT with the correct password on that paste leaves `uploaderIp` as `203.0.113.7`, including when the PUT carries a different `CF-Connecting-IP` header.
- A POST without a `CF-Connecting-IP` header returns a successful response and stores no `uploaderIp`.
- A POST with an empty `CF-Connecting-IP` header succeeds and stores no `uploaderIp`.
- A PUT on a paste with no stored `uploaderIp` succeeds and stores none.
- After `getPaste` triggers an access-counter rewrite, the stored metadata still has the `uploaderIp`.
- The JSON responses of POST and PUT do not contain the IP address.
- A header value longer than the maximum is truncated to the maximum length.
- `npm run test:factory` and `npm run typecheck` pass.

## Risks and rollback

- Privacy: an IP address is personal data in many jurisdictions (e.g. GDPR). The metadata expires with the paste, but deployers may need to mention it in their privacy notice. The IP is never returned by the API.
- Metadata loss: if `migratePasteMetadata` were not updated, the IP would be dropped on the next access-counter write. Covered by a test.
- Spoofing: `CF-Connecting-IP` is only trustworthy behind Cloudflare, which is this project's deployment model; elsewhere a client can set it. Noted in the code comment.
- Tier: the change touches only worker handler and storage code and looks consistent with the medium tier; no sign it is riskier.
- Rollback: revert the commit. The extra optional field in already stored metadata is ignored by the old code, so no data migration is needed.

## Assumptions

- The IP is stored as the raw header string; IPv4 and IPv6 are both accepted as-is.
- For multipart uploads, the IP of the `/mpu/complete` request is recorded; the `/mpu/create` request is not changed.
- Existing pastes have no IP and that is acceptable.

## Open questions

- Should the IP be hashed or otherwise protected, or should there be a retention rule shorter than the paste's own expiry? Assumed no for now.
- How will operators read the stored IP (KV dashboard or wrangler)? The ticket puts an admin page out of scope.
