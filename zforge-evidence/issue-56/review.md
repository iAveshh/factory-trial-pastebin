# Review

Diff reviewed: worker/index.ts (new GET /limits branch, fix commit bd983f1, and refactor commit 7a0a63e) and worker/test/limits.spec.ts.

## Spec compliance
- 200 JSON with numeric `maxExpirationSeconds` and `maxPasteBytes`: met, tested.
- Whole numbers above zero, exactly two keys, no strings: met, tested.
- Values equal parseExpiration/parseSize of env, and follow a modified env: met, tested.
- Content-Type application/json and Cache-Control no-store: met, tested.
- `/limits?x=1` answers; `/limits/` not special-cased; non-GET methods keep status codes: met, tested.
- Existing tests pass (`npm run test:factory`: 38 files, 304 tests passed, re-run in this verify run after the refactor commit 7a0a63e).

## Findings
- Resolved: the AI review found that the `!` assertions on `parseExpiration`/`parseSize` would send `null` into the body when a setting cannot be parsed. Commit bd983f1 now checks for `null` and throws a `WorkerError(500, "server limits are misconfigured")`, with a test covering both settings. This replaces the spec's note that the assertions yield a 500.
- Checked: refactor 7a0a63e shares one `JSON_NO_STORE_HEADERS` constant across /health, /version and /limits. Behaviour is unchanged (same two headers; `Response` copies the init headers, so sharing the object is safe). Existing health/version and new limits header tests pass.
- None open. No dead code, no unrelated changes.
