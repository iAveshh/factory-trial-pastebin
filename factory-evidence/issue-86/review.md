# Review: issue-86

Diff scope: one new file, `shared/test/dbping.spec.ts`. No `worker/`, `frontend/`, package or config changes.

Test evidence: the workflow's `npm run test:factory && npm run check:factory` exited 0 (test-result.json); the live test ran and logged its line in test-output.txt (11 tests in the file, 348 in total). The workflow reruns the tests after this run.

## Acceptance criteria

- Imports only `node:net` and vitest; package.json and lockfile unchanged: met.
- Missing or empty FACTORY_DB_HOST or FACTORY_DB_PORT fails, naming the variable, never skipped: met. `readDbConfig` throws naming the variable. The CI-only skip added in 1c226bf was removed in 01122da, so the live test has no skip path.
- 8-byte SSLRequest sent, N or S accepted: met (stub test compares bytes).
- Other answers (other byte, more than one byte) fail: met.
- 10 s timeout with the stated message, socket destroyed: met (tested with a 200 ms override; the live test has a 15 s vitest timeout).
- One log line with variable names only; no values or FACTORY_DB_URL: met.
- Suite passes: met.
- No worker/ or frontend/ change: met.

## Findings

- Resolved: the earlier CI-only skip contradicted "never skipped". It was removed in commit 01122da. No finding is open.
- Observation, no change needed: the helpers live in the spec file, which is fine for a test-only change.
