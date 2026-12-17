# Record the uploader's IP address with each paste (issue-42, #42)

## Why

When a paste is reported for abuse there is no way to tell who uploaded it. Recording the uploader's IP address lets operators trace abuse.

## What changed

Paste metadata has a new optional `uploaderIp` field. On `POST` (including the completing request of a multipart upload) the worker stores the `CF-Connecting-IP` header value, cut to 64 characters (`MAX_UPLOADER_IP_LENGTH`). A missing or empty header stores nothing and the upload still succeeds. `updatePaste` always keeps the original IP, so a `PUT` cannot change it, even if it sends its own header. `migratePasteMetadata` copies the field, so the access-counter rewrite does not drop it. The API responses are unchanged and do not contain the IP.

## How verified

- `npm run test:factory`: 36 files, 302 tests passed, including the new `worker/test/uploaderIp.spec.ts` (create, update, access-counter rewrite, POST with, without, empty and overlong header, PUT keeping the IP, no IP in POST or PUT response bodies) and a multipart test in `worker/test/mpu.spec.ts`.
- `npm run typecheck`: passed.
- Review and security review written to evidence; the pre-done checkpoint was approved by the reviewer.
- Not verified: behaviour behind real Cloudflare edge headers, and how operators read the stored IP.

## Risk and rollback

An IP address is personal data, so deployers may need to update their privacy notice; whether to hash it or limit retention is an open question. The header is trustworthy only behind Cloudflare. Revert the commit to roll back; the extra stored field is ignored by older code, so no data migration is needed.

## Out of scope

An abuse-report form or admin page, backfilling existing pastes, and exposing the IP to clients.
