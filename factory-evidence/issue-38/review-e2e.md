# End to end

Created paste /JpBF with POST / (expireAt 2026-12-24T09:08:26.000Z).

- Criterion 1 (GET has X-Paste-Expires): FAIL. The header is absent from the response.
- Criterion 2 (HEAD has the same value): FAIL. The header is absent.
- Criterion 3 (missing paste is 404 without the header): PASS. GET /notexist returned 404 with no header.
- Criterion 4 (header listed in Access-Control-Expose-Headers): FAIL. The list is only `Content-Disposition`.
- Criterion 5 (existing headers unchanged): PASS. Content-Disposition, cache-control and the other existing headers are present as before.
- Criterion 6 (test:factory and typecheck pass): not exercised in this stage.

Note: app.log shows `vite: not found` from build:frontend, so the running server may be stale and not built from this branch. The code in the diff does set the header and list it in the expose list.
