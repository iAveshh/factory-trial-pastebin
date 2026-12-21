# Review: issue-86

Diff scope: one new file, `shared/test/dbping.spec.ts`. No `worker/`, `frontend/`, package or config changes.

Test evidence: the workflow's `npm run test:factory && npm run check:factory` exited 0 (test-result.json).

## Acceptance criteria

- Imports only `node:net` and vitest; package.json and lockfile unchanged: met.
- Missing or empty FACTORY_DB_HOST or FACTORY_DB_PORT fails, naming the variable, never skipped: partly met. `readDbConfig` fails naming the variable (unit tests). However, commit 1c226bf added a skip of the live test when `FACTORY_DB_HOST` is unset and `CI=true`, so in that one case the test is skipped. This deviates from the spec.
- 8-byte SSLRequest sent, N or S accepted: met (stub test compares bytes).
- Other answers (other byte, more than one byte) fail: met.
- 10 s timeout with the stated message, socket destroyed: met (tested with a 200 ms override; the live test has a 15 s vitest timeout).
- One log line with variable names only; no values or FACTORY_DB_URL: met.
- Suite passes: met.
- No worker/ or frontend/ change: met.

## Findings

- Open (needs a human decision): the CI-only skip in the live test contradicts the spec's "never skipped". It was added so CI passes where no database is provided. A missing database in CI is therefore not caught. Either accept the deviation and update the spec, or provide the database in CI and remove the skip. Not changed here, because removing it would fail CI.
- Observation, no change needed: the helpers live in the spec file, which is fine for a test-only change.
