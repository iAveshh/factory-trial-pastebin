# Review

Diff reviewed: worker/handlers/handleRead.ts, worker/storage/storage.ts, worker/test/expireHeader.spec.ts, doc/api.md.

## Spec compliance
- GET returns X-Paste-Expires equal to metadata expireAt: met (test "GET returns X-Paste-Expires equal to expireAt").
- HEAD returns the same value: met (HEAD test).
- Missing paste stays 404 with no header: met (404 test).
- Access-Control-Expose-Headers lists X-Paste-Expires and keeps Content-Disposition: met (CORS test).
- Existing headers unchanged: met (Content-Disposition, highlight, ETag test).
- 304 left unchanged per non-goals: covered by a test.
- test:factory and typecheck: exit 0 in test-result.json.

## Correctness and quality
- A small helper `expireAtIso` is shared by the read handler and `metaResponseFromMetadata`, so both use one format. No extra storage read.
- No dead code and no unrelated changes. doc/api.md documents the header.

## Findings
- None blocking. Cached responses from before deploy lack the header until they refresh, which is an accepted risk in the spec.
