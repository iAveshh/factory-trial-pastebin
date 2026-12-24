# End to end: KAN-19

`shortenMiddle` has no caller in the worker or the frontend (a non-goal of the spec), so no request to the running app can reach it. No criterion was exercised end to end, so none is counted as passed or failed here.

Requests sent, which show only that the app starts and serves pages with this change:

- `GET /`: 200
- `HEAD /`: 200
- `GET /doc/api`: 200
- `GET /doc/curl`: 200
- `GET /live`: 200
- screenshot of `/`: `review-e2e-1.png`, the home page renders

How each criterion was checked instead (code reading and zforge's trusted test run, `test-output.txt`, exit 0):

1. Unchanged at or below `max`: not exercisable end to end; code and unit test.
2. Exactly `max` characters when cut: not exercisable end to end; code and unit test.
3. Start gets the extra character: not exercisable end to end; code and unit test.
4. `RangeError` below 3: not exercisable end to end; code and unit test.
5. Unit tests exist: not an app behaviour; test file and test output.
