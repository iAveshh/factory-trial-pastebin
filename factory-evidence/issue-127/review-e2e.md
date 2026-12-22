# End to end, issue-127

App at http://localhost:8787, exercised with `review http` and `review screenshot`.

1. PASS: POST `a b` answers 200, application/json, `{"words":2}`.
2. PASS: POST with two spaces, `a`, two newlines, `b`, space answers 200 `{"words":2}`.
3. PASS: POST with no body, an empty body and a separators-only body each answer 200 `{"words":0}`.
4. PASS: POST with a tab and spaces between four letters answers `{"words":4}`. Carriage return, non-breaking space and split chunks were not sent live; the tests for them passed.
5. Not exercised live (a 1 MiB body could not be prepared here). Checked from the code and the passing tests in wordCount.spec.ts.
6. PASS: GET answers 404 with no word count (screenshot `review-e2e-1.png`).
7. Not an end to end check. The trusted test run exited 0 (41 files, 349 tests).

The app log shows only the request lines for /api/word-count, none of the submitted text.
