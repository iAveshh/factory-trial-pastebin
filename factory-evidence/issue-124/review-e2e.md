# End to end: issue-124

`formatDuration` has no callers and no HTTP or page surface, so no request to the app can call it.

- App smoke check: `GET /` returned HTTP 200 with the home page. Pass.
- AC1 to AC8: not exercisable through the app. Checked from the code and the factory's trusted test run (17 `formatDuration` cases passed).
- AC9: not exercisable through the app. Checked from the changed files list and the diff.
