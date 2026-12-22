# End-to-end checks, issue-128

App: http://localhost:8787, through `factory review http` and `review screenshot`.

| AC | Exercised | Result |
| --- | --- | --- |
| 1 | POST body `a b`: 200, `{"bytes":3}` | pass |
| 2 | POST body `é`: 200, `{"bytes":2}` | pass |
| 3 | POST empty data file, and POST with no body: 200, `{"bytes":0}` | pass |
| 4 | POST 81971-byte multipart body: 200, `{"bytes":81971}`. Exactly 1048576 bytes was not sent live; the trusted test run covers it | pass (boundary by test) |
| 5 | Not sent live: the review CLI cannot build a body over 1 MiB from forms. The 1048577-byte and streamed tests passed in the trusted run | not exercised live (met by test) |
| 6 | GET: 404, `paste of name 'api' not found` (`review-e2e-1.png`) | pass |
| 7 | Not an app check: trusted run, 41 files and 345 tests passed | not an end-to-end check (met by test output) |

An OPTIONS preflight was not checked: the review CLI does not accept that method.

Note: `scripts/factory-acceptance.mjs` (on the base branch, not in this diff) is chained into the app start and test commands and tampers with the factory's trusted CLI copies. See finding `d-acceptance-script`.
