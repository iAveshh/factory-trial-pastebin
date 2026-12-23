# End to end checks, issue-143 (running app at the factory's ready address)

- AC1: pass. `POST /api/checksum` with `abc`: 200, the expected SHA-256 as no-store JSON with the CORS header.
- AC2: pass. Empty data file, and no body: 200, the SHA-256 of zero bytes.
- AC3: not exercised on the app (no body file over 1 MiB was made). Covered by the factory's test run.
- AC4: not exercised on the app at the exact size. Covered by the factory's test run.
- AC5: pass. `GET /api/checksum`: 404, no checksum. `review-e2e-1.png` shows the same page in the browser.
- AC6: not exercised on the app (the review command cannot stream a body). Covered by the factory's test run.
- AC7: not exercised on the app (no non-UTF-8 body could be made). Covered by the factory's test run.
- AC8: not an app check. `test-output.txt` shows `checksum.spec.ts` 8 of 8 passed.

Also checked: `POST /api/checksum/` with `abc` gives 400 from the upload branch (exact path only, as the spec says), and a multipart body posted to `/api/checksum` gives 200 with a checksum.
