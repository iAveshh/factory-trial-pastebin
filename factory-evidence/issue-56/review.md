# Review

Diff reviewed: worker/index.ts (new GET /limits branch) and worker/test/limits.spec.ts.

## Spec compliance
- 200 JSON with numeric `maxExpirationSeconds` and `maxPasteBytes`: met, tested.
- Whole numbers above zero, exactly two keys, no strings: met, tested.
- Values equal parseExpiration/parseSize of env, and follow a modified env: met, tested.
- Content-Type application/json and Cache-Control no-store: met, tested.
- `/limits?x=1` answers; `/limits/` not special-cased; non-GET methods keep status codes: met, tested.
- Existing tests pass (test:factory and check:factory exit 0).

## Findings
- None open. No dead code, no unrelated changes. The `!` assertions match the enforcement code paths, as the spec records.
