# End to end

The running app has no `BASIC_AUTH` configured, so the 401 paths cannot be reached through it.

- Criteria 1, 2, 3 (401 with `Cache-Control: no-store`): not exercisable end to end. `POST /` with no `Authorization` header and with a bogus `Authorization: [REDACTED]
- Criterion 4 (auth skipped when `BASIC_AUTH` is empty): pass. `GET /` and `POST /` returned 200 with no credentials.
- Criterion 5 (existing tests, `pnpm fmt`): not run, because the shell rules do not allow it.

No screenshots were taken.
