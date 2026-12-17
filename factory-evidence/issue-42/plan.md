# Plan: record the uploader's IP address with each paste (issue-42)

Tier: medium. Commands used: `npm run test:factory`, `npm run typecheck` (install, if needed: `npx --yes pnpm@10 install --frozen-lockfile`). No other project command is used. Every task leaves the tree green. Test helpers `upload(ctx, kv, {method, url, headers})`, `workerFetch`, `env.PB.getWithMetadata` are in `worker/test/testUtils.ts`.

Constant: `MAX_UPLOADER_IP_LENGTH = 64`, exported from `worker/handlers/handleWrite.ts`. Truncation uses `.slice(0, MAX_UPLOADER_IP_LENGTH)` in the handler, before `createPaste`.

## Task 1: storage keeps `uploaderIp` (create, update, migrate)

Files: `worker/storage/storage.ts`, new `worker/test/uploaderIp.spec.ts`.

1. Write failing tests first in `worker/test/uploaderIp.spec.ts` (storage level, calling `createPaste`, `updatePaste` and `getPaste` with `env` and a context from `cloudflare:test`):
   - `createPaste` with `uploaderIp: "203.0.113.7"` stores it in `env.PB` metadata.
   - `createPaste` without `uploaderIp` stores none (`undefined`).
   - `updatePaste` called with `options.uploaderIp: "198.51.100.9"` on a paste whose original metadata has `203.0.113.7` keeps `203.0.113.7`.
   - `updatePaste` on a paste with no `uploaderIp` stores none, even if the option is passed.
   - With `Math.random` mocked to 0 (as in `accessCounter.spec.ts`), `getPaste` then `waitOnExecutionContext` leaves `uploaderIp` in the stored metadata (the migrate test).
2. Run `npm run test:factory`. Expected: the new tests fail (a type error or an undefined IP), existing tests pass.
3. Implement in `worker/storage/storage.ts`:
   - add `uploaderIp?: string` to `PasteMetadata` and `PasteMetadataInStorage`;
   - `migratePasteMetadata` adds `uploaderIp: original.uploaderIp`;
   - `WriteOptions` adds `uploaderIp?: string`;
   - `createPaste` metadata adds `uploaderIp: options.uploaderIp`;
   - `updatePaste` metadata adds `uploaderIp: originalMetadata.uploaderIp`, with a comment that the option is ignored on purpose.
   - Do not touch `metaResponseFromMetadata`.
4. Run `npm run test:factory` and `npm run typecheck`. Expected: both pass.
5. Commit: `feat: store uploader IP in paste metadata`.

Covers criteria: update keeps IP, PUT with no stored IP stores none, access-counter rewrite keeps the IP.

## Task 2: handler reads `CF-Connecting-IP` on POST

Files: `worker/handlers/handleWrite.ts`, `worker/test/uploaderIp.spec.ts`.

1. Add failing handler-level tests using `upload` with `headers`:
   - POST with `CF-Connecting-IP: 203.0.113.7` stores `uploaderIp` `203.0.113.7` (read the name from the response `url`, then `env.PB.getWithMetadata`).
   - POST without the header returns 200 and stores no `uploaderIp`.
   - POST with an empty header value succeeds and stores none.
   - POST with a header of 100 characters stores exactly `MAX_UPLOADER_IP_LENGTH` (64) characters, the first 64 of the value; the test imports the constant.
   - PUT with the right password (from `manageUrl`) and a different `CF-Connecting-IP` header leaves the stored IP as `203.0.113.7`.
   - POST and PUT response bodies: `JSON.stringify` of each does not contain the IP string and has no `uploaderIp` key.
   - Multipart: in `worker/test/mpu.spec.ts`, extend one existing full create/upload/complete flow so the `/mpu/complete` request carries `CF-Connecting-IP: 203.0.113.7`, then assert the stored metadata has that `uploaderIp`. It fails first because the handler does not yet pass the IP.
   - Tests that already pass before the implementation (no header, empty header, no leak in responses) are regression guards; the failing-first ones are the stored-IP, truncation, migrate and PUT-keeps-IP cases.
2. Run `npm run test:factory`. Expected: the new handler tests fail, the rest pass.
3. Implement in `handlePostOrPut`:
   - export `const MAX_UPLOADER_IP_LENGTH = 64`;
   - in the POST branch only, `const uploaderIp = request.headers.get("CF-Connecting-IP")?.slice(0, MAX_UPLOADER_IP_LENGTH) || undefined`, with a comment that the header is trustworthy only behind Cloudflare and is truncated to bound metadata size;
   - pass `uploaderIp` to `createPaste`. The PUT branch is not changed.
4. Run `npm run test:factory` and `npm run typecheck`. Expected: both pass.
5. Commit: `feat: record CF-Connecting-IP of the uploader on POST`.

Covers criteria: POST stores IP, missing and empty header, truncation, responses do not leak the IP, PUT ignores a new header.

## Task 3: format and final check

1. Run `pnpm fmt` if it is available to the run; otherwise match the existing style by hand (no semicolons, double quotes, 2-space indent).
2. Run `npm run test:factory` and `npm run typecheck`. Expected: both pass (the last acceptance criterion).
3. Commit if formatting changed anything: `chore: format`.

## Acceptance criteria map

| Criterion | Task |
| --- | --- |
| POST stores `203.0.113.7` | 2 (and 1 at storage level) |
| PUT keeps IP, also with a different header | 1, 2 |
| POST without header succeeds, none stored | 2 |
| POST with empty header succeeds, none stored | 2 |
| PUT on a paste without IP stores none | 1 |
| IP survives the access-counter rewrite | 1 |
| POST and PUT responses do not contain the IP | 2 |
| Overlong header truncated to the maximum | 2 |
| `npm run test:factory` and `npm run typecheck` pass | 1, 2, 3 |

## Notes

- No schema version bump and no data migration; rollback is a revert.
- Open spec questions (hashing, retention, operator access) are not decided in this plan; the stored value is the raw header string.
