# Plan: return the expiry time on paste reads (issue-38)

Commands used: `npm run test:factory`, `npm run typecheck`. Tier: medium.

## Task 1: Failing tests for the `X-Paste-Expires` header

Files: create `worker/test/expireHeader.spec.ts` (imports as in `worker/test/head.spec.ts`: `upload`, `workerFetch`, `genRandomBlob`, `addRole` from `./testUtils.js`, `createExecutionContext` from `cloudflare:test`).

Tests:
1. GET `/<name>` of an uploaded paste: `X-Paste-Expires` is present, parses as a date, and equals `expireAt` from `GET /m/<name>` (use `addRole(url, "m")`, parse JSON).
2. HEAD `/<name>` returns the same value as GET.
3. `Access-Control-Expose-Headers` on GET includes `X-Paste-Expires` and still includes `Content-Disposition`.
4. GET `/<name>` of a missing name returns 404 with no `X-Paste-Expires`.
5. Existing headers unchanged: `Content-Disposition` is `inline`, `ETag` present when the paste has one (assert it equals what a second GET gives), and an upload with `lang` still returns `X-PB-Highlight-Language` and lists it in the expose header.
6. The 304 response (GET with `If-Modified-Since` set to a future date) has no `X-Paste-Expires`.

Run: `npm run test:factory`. Expected: tests 1-3 fail (header missing), 4-6 pass.
Commit: `test: cover X-Paste-Expires on paste reads`

## Task 2: Implement the header

Files:
- `worker/storage/storage.ts`: add and export `expireAtIso(metadata: { willExpireAtUnix: number }): string` returning `new Date(metadata.willExpireAtUnix * 1000).toISOString()`. Use it for `expireAt` in `metaResponseFromMetadata` (line 66), so both share one format.
- `worker/handlers/handleRead.ts`: import `expireAtIso`. In the default response block, after the `exposeHeaders` declaration (line 453), add `headers["X-Paste-Expires"] = expireAtIso(item.metadata)` and `exposeHeaders.push("X-Paste-Expires")`. `handleCors.ts` is unchanged.

Run: `npm run test:factory`, then `npm run typecheck`. Expected: all pass.
Commit: `feat: return X-Paste-Expires on paste reads`

## Task 3: Document the header

File: `doc/api.md`: after line 17 (the `X-PB-Highlight-Language` sentence) add: "Reading a paste with `GET` or `HEAD` also returns an `X-Paste-Expires` header with the expiry time in ISO 8601 UTC, the same value as `expireAt` in the metadata endpoint. It is listed in `Access-Control-Expose-Headers`." The file has no other exposed-headers list.

Run: `npm run test:factory` (docs may be tested by `docPages.spec.ts`). Expected: pass.
Commit: `docs: describe the X-Paste-Expires header`

## Coverage of acceptance criteria

- GET returns the header equal to `expireAt`: tasks 1 (test 1), 2.
- HEAD returns the same value: tasks 1 (test 2), 2.
- Missing paste is 404 without the header: task 1 (test 4).
- Expose-Headers includes it: tasks 1 (test 3), 2.
- Existing headers unchanged: task 1 (test 5), run of the whole suite.
- `npm run test:factory` and `npm run typecheck` pass: task 2, task 3.
