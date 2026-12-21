# Plan: remember the uploader's IP address with each new paste (issue-112)

Tier: medium. Worker only. Test command: `npm run test:factory`; check command: `npm run check:factory`. Tests run with the FACTORY_* service variables set; none of them is needed by the new tests (the KV binding comes from `cloudflare:test`). The factory formats the files, so there is no formatting step.

## Task 1: store `uploaderIp` on create and keep it through rewrites (criteria 1, 2, 4, 5)

Files:
- Create `worker/test/uploaderIp.spec.ts`
- Modify `worker/storage/storage.ts`
- Modify `worker/handlers/handleWrite.ts`

Steps:
1. Write the failing tests first in `worker/test/uploaderIp.spec.ts`. Use `upload`, `workerFetch`, `genRandomBlob` from `./testUtils.js` and `env`, `createExecutionContext`, `waitOnExecutionContext` from `cloudflare:test`, and the pattern of `accessCounter.spec.ts` to read `env.PB.getWithMetadata<PasteMetadata>("~" + name)`. Tests:
   - POST with `headers: { "CF-Connecting-IP": "203.0.113.7" }` and `n: name`: KV metadata `uploaderIp` is `"203.0.113.7"` (criterion 1).
   - POST without the header succeeds; `"uploaderIp" in metadata` is false (criterion 2).
   - A whitespace-only header: the upload succeeds and no `uploaderIp` is stored. A padded value `"  203.0.113.7 "` is stored trimmed.
   - 64-character header is stored; 65-character header is not stored and the upload still succeeds (criterion 5).
   - PUT update (URL from the POST response `manageUrl`, with the header set to a different address `198.51.100.9`) leaves `uploaderIp` as the original (criterion 4). Also a PUT `/mpu/complete` update, following the setup in `worker/test/mpu.spec.ts`.
   - Access counter rewrite: stub `Math.random` to 0 (`vi.spyOn(Math, "random").mockReturnValue(0)`, restore in `afterEach`), GET the paste, `waitOnExecutionContext`, check `accessCounter` is 1 and `uploaderIp` unchanged (criterion 4).
   - A POST `/mpu/complete` creation with the header stores the address (same MPU setup).
2. Run `npm run test:factory`. Expected: the new tests fail (no `uploaderIp` stored), all others pass.
3. Implement in `worker/storage/storage.ts`: add `uploaderIp?: string` to `PasteMetadata`, `PasteMetadataInStorage` and `WriteOptions`; copy it in `migratePasteMetadata`; set `uploaderIp: options.uploaderIp` in `createPaste`; set `uploaderIp: originalMetadata.uploaderIp` in `updatePaste`. Do not touch `metaResponseFromMetadata`.
4. Implement in `worker/handlers/handleWrite.ts` (create branch only): `const ip = request.headers.get("CF-Connecting-IP")?.trim()`; `uploaderIp = ip && ip.length <= 64 ? ip : undefined` (a named constant `UPLOADER_IP_MAX_LENGTH = 64`); pass `uploaderIp` to `createPaste`. The update branch does not pass it.
5. Run `npm run test:factory`. Expected: all pass.
6. Commit: `Store the uploader IP in new pastes' KV metadata (issue-112)`.

## Task 2: the address is never returned (criterion 3)

Files:
- Modify `worker/test/uploaderIp.spec.ts`

Steps:
1. Add a test that uploads with `CF-Connecting-IP: 203.0.113.7` and a recognisable name, then collects the response of: the POST create (body and headers), GET raw, HEAD (including meta headers), the HTML display page (the same paste fetched with `Accept: text/html` or the display URL form used in `worker/test/htmlPreview.spec.ts` / `ssr.spec.ts`), and the PUT update (body and headers). Assert that no body text and no header name or value contains `203.0.113.7`, and that the JSON bodies have no `uploaderIp` key.
2. Run `npm run test:factory`. Expected: passes (the explicit field list in `metaResponseFromMetadata` already excludes the address); this test guards against a later leak. If it fails, fix the leaking response rather than the test.
3. Commit: `Test that the uploader IP is never returned (issue-112)`.

## Task 3: full verification (criterion 6)

Steps:
1. Run `npm run test:factory`. Expected: all tests, new and existing, pass.
2. Run `npm run check:factory`. Expected: passes.
3. No commit unless a fix was needed.

## Criteria map
- 1: Task 1 (create test)
- 2: Task 1 (no-header test)
- 3: Task 2
- 4: Task 1 (PUT, MPU complete, counter rewrite tests)
- 5: Task 1 (64 / 65 characters)
- 6: Task 3

## Notes for the PR
The PR description must flag the open questions: retention (paste lifetime as built), raw versus hashed or truncated storage (raw as built), and whether `doc/tos.md` or the privacy policy needs an update (not changed here).
