# End to end, KAN-19

`shortenMiddle` has no caller in the worker or the frontend (a non-goal of the spec), so no request to the running app can reach it. No acceptance criterion could be exercised end to end.

Smoke request: `GET /` returned HTTP 200 with the home page. This shows that the app runs. It says nothing about the criteria.

| Criterion | End to end | Checked instead by |
|---|---|---|
| 1 | not exercised | code and the trusted test results |
| 2 | not exercised | code and the trusted test results |
| 3 | not exercised | code and the trusted test results |
| 4 | not exercised | code and the trusted test results |
| 5 | not exercised | the test file and the trusted test results |

No screenshots.
