# End to end, issue-124

`formatDuration` has no callers, so no request to the app can reach it. The app checks below are smoke checks only.

## App smoke checks

- `GET /`: pass, HTTP 200.
- Screenshot of `/`: pass, the page renders (`review-e2e-1.png`).

## Acceptance criteria

None of criteria 1 to 9 is observable through the app. They were checked against the code and the trusted test run, not end to end.

- 1 to 8: the matching cases in `shared/test/formatDuration.spec.ts` are among the 17 passing tests in `test-output.txt`.
- 9: the diff holds only the helper and its test.
