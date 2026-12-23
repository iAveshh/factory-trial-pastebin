# End to end, issue-128

App: http://localhost:8787

| AC | Exercised | Result |
| --- | --- | --- |
| 1 | POST /api/byte-count, body `a b`: 200 `{"bytes":3}` | pass |
| 2 | POST, body `é`: 200 `{"bytes":2}` | pass |
| 3 | POST, empty body: 200 `{"bytes":0}` | pass |
| 4 | Not sent live: no 1048576-byte request file could be made here. Trusted test passed. | not exercised |
| 5 | Not sent live, for the same reason. Trusted tests passed. | not exercised |
| 6 | GET /api/byte-count: 404 (review-e2e-1.png) | pass |
| 7 | Trusted test output: 41 files, 345 tests passed | not an app check |

Also sent: a multipart form (`c=hello`), 200 `{"bytes":151}`, counted with its encoding; POST /api/byte-count/ (trailing slash), 400 from paste creation, as the spec's assumptions say.
