# Review

## Spec compliance
- e=30s and e=0 return 400 with the required message: covered by "expire shorter than 60 seconds is refused" (also 59 and 0.5m).
- e=60 and e=1m succeed with expirationSeconds 60: covered.
- No `e` uses the default and `100d` is still clipped: existing tests in uploadOptions.spec.ts still pass, and the check sits before the clipping and does not change it.
- PUT with a short `e` is refused: covered by a new test.

## Correctness and quality
- The change is a named constant plus one guard in `worker/handlers/handleWrite.ts`, placed after the parse check and before clipping. `parseExpiration` is unchanged.
- No dead code and no unrelated changes. The diff touches two files: the handler and its spec.
- Tests and typecheck: `npm run test:factory && npm run typecheck` exited 0 (test-result.json).

## Findings
- None blocking. Note: the message hard-codes "60" instead of using the constant. This is minor, and the spec fixes the message text.
