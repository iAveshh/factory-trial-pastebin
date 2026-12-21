# Plan: store the last reader's IP address with the paste (issue-117)

Tier: medium. Test command: `npm run test:factory`. Build/check command: `npm run check:factory`. Install: `npx --yes pnpm@10 install --frozen-lockfile` (only if dependencies are missing). No formatting step: the factory formats the change's files.

Files: `worker/storage/storage.ts`, `worker/handlers/handleRead.ts`, new `worker/test/readerIp.spec.ts`. Tests read metadata back with `env.PB.getWithMetadata<PasteMetadata>("~" + name)` and use `upload`, `workerFetch`, `createExecutionContext`, `waitOnExecutionContext` from `worker/test/testUtils.ts` and `cloudflare:test`, as in `accessCounter.spec.ts`. Reads pass the header with `workerFetch(ctx, new Request(url, { headers: { "CF-Connecting-IP": "203.0.113.7" } }))`.

## Task 1: metadata field survives migration, update and the counter write (AC 8, part of 6)

1. Write failing tests in `worker/test/readerIp.spec.ts` (setup: `vi.spyOn(Math, "random")`, restored in `afterEach`):
   - "lastReaderIp survives an update": upload a paste, write `lastReaderIp: "203.0.113.7"` directly into its KV metadata with `env.PB.put` (same value, same metadata plus the field, `expiration` from `willExpireAtUnix`), PUT new content to the paste (same upload helper/PUT as other update tests in `worker/test`; find it with grep for an existing update test), then check the stored metadata still has `lastReaderIp`.
   - "lastReaderIp survives the counter write": with `Math.random` mocked to 0, seed `lastReaderIp` the same way, read the paste with no header, wait on the context, check `accessCounter` is 1 and `lastReaderIp` is still there.
   - "meta response has no IP": seed `lastReaderIp`, GET `/m/<name>` (use `addRole`), check the body text does not contain `203.0.113.7` and the response headers do not either.
2. Run `npm run test:factory`. Expected: the two survival tests fail, the meta test passes.
3. Implement in `storage.ts`: add `lastReaderIp?: string` to `PasteMetadata` and `PasteMetadataInStorage`; copy `lastReaderIp: original.lastReaderIp` in `migratePasteMetadata`; in `updatePaste` add `lastReaderIp: originalMetadata.lastReaderIp`. Do not touch `metaResponseFromMetadata` and `createPaste`.
4. Run `npm run test:factory`. Expected: all pass.
5. Commit: `Keep lastReaderIp in paste metadata through migration and update`.

## Task 2: record the reader's IP on a successful read (AC 1, 2, 3, 4, 5, 6)

1. Add failing tests to `readerIp.spec.ts`:
   - AC1: read with `CF-Connecting-IP: 203.0.113.7`, wait on context, metadata `lastReaderIp` is `203.0.113.7`.
   - AC2: a second read with `198.51.100.9` replaces it.
   - AC3: after a stored value, a read without the header (and one with a whitespace-only header) leaves the value and returns 200 with the normal body; on a fresh paste no `lastReaderIp` key is present.
   - AC4: read of a name that does not exist with the header returns 404 and `env.PB.get` of the key is null.
   - AC5: seed an expired paste (put with `willExpireAtUnix` in the past via `env.PB.put` with valid metadata and a future KV `expiration`), read with the header, 404, and no `lastReaderIp` in storage (the key is deleted by the existing expiry branch).
   - AC6: read, `/a`, HEAD with `/u` role, `/m`, and a PUT response: body text and every header value do not contain the IP.
   - R2 miss: with `Math.random` mocked to 0, seed a paste by `env.PB.put("~name", "", { metadata: {... location: "R2" ...}, expiration })` with no object in `env.R2`; a read with the header returns 404, stores no IP and leaves `accessCounter` at 0 (today the counter is bumped before the miss, so this test fails first).
2. Run `npm run test:factory`. Expected: AC1, AC2 and the R2-miss test fail; the no-header, whitespace, 404, expired and no-leak tests pass already and guard the implementation against regressions.
3. Implement:
   - `storage.ts`: `GetPasteOptions.readerIp?: string`. Replace `updateAccessCounter` with `recordRead(env, short, value, metadata, readerIp)`: compute `ipChanged = readerIp !== undefined && readerIp !== metadata.lastReaderIp` and `bumpCounter = Math.random() < 0.01`; return when neither; set `metadata.lastReaderIp` when `ipChanged`, `metadata.accessCounter += 1` when `bumpCounter`; one `env.PB.put(short, value, { metadata, expiration: metadata.willExpireAtUnix })` with the existing 429-ignoring try/catch. The stale-write check is added in Task 3, test first.
   - In `getPaste`: keep scheduling the expiry delete in `waitUntil` when `expired`, return null. Move the write scheduling after the R2 lookup: for R2, `get` the object, return null on a miss; then `ctx.waitUntil(recordRead(...))` and return the decoded content.
   - `handleRead.ts` `handleGet`: pass `readerIp` from `request.headers.get("CF-Connecting-IP")?.trim() || undefined` in the `getPaste` options.
4. Run `npm run test:factory`. Expected: all pass.
5. Commit: `Store the last reader IP address in paste metadata`.

## Task 3: no write-back after a concurrent change (AC 7)

`lastModifiedAtUnix` has one-second resolution, so the tests must not rely on a real PUT landing in a later second. They change the stored paste directly in KV.

1. Add failing tests: (a) read with a new IP but do not wait on the context yet; then overwrite the key with `env.PB.put` using different content and the same metadata with `lastModifiedAtUnix` increased by 1 (and `expiration` from `willExpireAtUnix`); then `waitOnExecutionContext`; the stored content and metadata are those of the overwrite (no `lastReaderIp` of the reader). (b) the same, but `env.PB.delete` the key in between; the key stays absent. A real PUT variant is not used.
2. Run `npm run test:factory`. Expected: both fail, because Task 2's `recordRead` writes without re-reading.
3. Implement in `recordRead` (storage.ts): just before the `put`, re-read the key's metadata with `env.PB.getWithMetadata<PasteMetadataInStorage>(short, { type: "stream" })` (cancel/ignore the stream); return without writing if the value is null or its `metadata.lastModifiedAtUnix` differs from `metadata.lastModifiedAtUnix`. The counter-only write gets the same check.
4. Run `npm run test:factory`. Expected: all pass.
5. Commit: `Skip the reader IP write when the paste changed or was deleted`.

## Task 4: final verification (AC 9)

1. Run `npm run test:factory`. Expected: all tests, including the new `readerIp.spec.ts` and `accessCounter.spec.ts`, pass.
2. Run `npm run check:factory` (the build/type check). Expected: passes.
3. No commit unless a fix was needed (message: `Fix check errors for reader IP`).

## Acceptance criteria map

AC1, AC2: Task 2. AC3, AC4, AC5: Task 2. AC6: Tasks 1 and 2. AC7: Task 3. AC8: Task 1. AC9: Task 4.
