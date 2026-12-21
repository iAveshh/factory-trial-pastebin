# Review: issue-86

Diff scope: one new file, `shared/test/dbping.spec.ts`. No `worker/`, `frontend/`, package or config changes.

Test evidence: `npm run test:factory` exit 0 (41 files, 348 tests passed); `npm run check:factory` (eslint and tsc) exit 0.

## Acceptance criteria

- Imports only `node:net` and vitest; package.json and lockfile unchanged: met.
- Missing or empty FACTORY_DB_HOST or FACTORY_DB_PORT fails, naming the variable, never skipped: met (readDbConfig tests).
- 8-byte SSLRequest (8, 80877103, big-endian) sent, N or S accepted: met (stub test compares bytes).
- Other answers (other byte, more than one byte) fail: met.
- 10 s timeout with the stated message, socket destroyed: met (tested with 200 ms override; real test has a 15 s vitest timeout).
- One log line with variable names only; no values or FACTORY_DB_URL: met.
- Suite passes: met.
- No worker/ or frontend/ change: met.

## Findings

- None blocking. Observation, no change needed: the pingDb and readDbConfig helpers live in the spec file, which is fine for a test-only change.

Open findings: none.
