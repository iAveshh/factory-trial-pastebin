# End to end, issue-108

The helper has no callers, so no app request reaches it. The requests show the app still serves; the criteria are checked through the code, the changed-file list and the trusted test output.

1. Pass. `GET /` 200, screenshot `review-e2e-1.png`; test "masks the password in the ticket example".
2. Pass. `HEAD /` 200; test "returns %s unchanged when there is no password".
3. Pass. `GET /doc/api` 200; test "returns a placeholder for invalid input %j".
4. Pass. `HEAD /doc/curl` 200; test "keeps user, host, port, path and query".
5. Pass. `HEAD /live` 200; no import in `shared/maskDbUrl.ts`, `package.json` unchanged.
6. Pass. `HEAD /doc/tos` 200; `test-output.txt`, Shared project, 14 tests passed.
7. Pass. `HEAD /favicon.ico` 200; `changed-files.txt` lists only two files under `shared/`.
