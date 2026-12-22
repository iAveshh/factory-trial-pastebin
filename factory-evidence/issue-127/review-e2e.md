# End to end checks (issue-127)

App at the `aiReview.e2e.ready` address, reached with `review http` and `review screenshot`.

- AC1: pass. POST `a b` answered 200, `application/json`, `{"words":2}`.
- AC2: pass. POST with leading, repeated and trailing separators answered 200 `{"words":2}`.
- AC3: pass. No body, empty body and separators-only body each answered 200 `{"words":0}`. The files written here hold spaces and newlines; tab and CR in a separators-only body are covered by the unit test.
- AC4: pass. A tab-separated body answered 200 `{"words":4}`, as expected for four words. CR, non-breaking space and split chunks were not sent live; they are covered by the passing unit tests and the code.
- AC5: not exercised live (no 1 MiB body could be produced here). Checked through the code and the passing trusted tests.
- AC6: pass. GET answered 404 with no word count (`review-e2e-1.png`).
- AC7: not an end to end check. Checked through `test-result.json` and `test-output.txt`.
