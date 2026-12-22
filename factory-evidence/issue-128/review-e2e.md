# End to end, issue-128

Against the running app at http://localhost:8787.

| AC | Request | Result |
| --- | --- | --- |
| 1 | POST /api/byte-count, body `a b` | pass: 200 `{"bytes":3}` |
| 2 | POST, body `é` | pass: 200 `{"bytes":2}` |
| 3 | POST, empty body | pass: 200 `{"bytes":0}` |
| 4 | POST, small multipart body (200, `{"bytes":306}`) | exactly 1 MiB not sent live; covered by the trusted test run |
| 5 | same request as AC 4 | a body over 1 MiB not sent live; covered by the trusted test run |
| 6 | GET /api/byte-count | pass: 404, no count (`review-e2e-1.png`) |
| 7 | not an app behaviour | trusted test run: 345 tests passed |

Live: 4 passed, 0 failed.
