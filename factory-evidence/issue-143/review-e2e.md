# End to end checks

App: http://localhost:8787, through `review http`. No screenshots: the change has no page.

1. Pass. `POST /api/checksum` with `abc`: 200 and the expected JSON. The same body with `Content-Type: multipart/form-data` gave the same hash.
2. Pass. Empty data file, and no body at all: both 200 with the SHA-256 of zero bytes.
3. Not exercised on the app: a body over 1 MiB could not be made with the review tools (forms are capped at 1 MiB). Covered by the trusted test run.
4. Not exercised at the exact size. A form body of about 130 KB gave 200; its hash was not compared, because the form boundary is random. The exact size is covered by the trusted test run.
5. Pass. `GET /api/checksum`: 404, `Error 404: paste of name 'api' not found`, no checksum.
6. Not exercised on the app: `review http` cannot stream a body without `Content-Length`. Covered by the trusted test run.
7. Not exercised on the app: a file with invalid UTF-8 could not be made with the review tools. Covered by the trusted test run.
8. Not an app check. The trusted test output shows `worker/test/checksum.spec.ts` with 8 tests passed, 346 of 346 overall.

Extra: `POST /api/checksum/` (trailing slash) gave 400 from the upload branch, as the spec assumes. The app log shows only the dev server's request lines, with no body content.

Counts: 3 criteria passed on the app (1, 2, 5), 0 failed.
