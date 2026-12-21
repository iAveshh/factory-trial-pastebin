# E2E

Not exercised. The screenshot command failed (no Playwright dir configured) and the http command's path was rewritten by the shell; a retry was denied.

- Criterion 1-3: not run against the app; diff and frontend test read, and they match. Not counted as passed.
- Criterion 4: not run; the new test in worker/test/version.spec.ts covers it by reading the diff.
- Criterion 5: not run.
