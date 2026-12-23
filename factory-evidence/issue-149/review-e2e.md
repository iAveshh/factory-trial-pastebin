# End to end (issue-149)

The helper has no caller, so no acceptance criterion can be exercised through the app. One request, `GET /`, was sent with `review http` as a smoke check for the whole change: 200 with the index page. No screenshot was taken.

- AC1: not exercised through the app; checked from code and the trusted test run.
- AC2: not exercised through the app; checked from code and the trusted test run.
- AC3: not exercised through the app; checked from code and the trusted test run.
- AC4: not an app behaviour; checked in test-output.txt.
- Smoke check, `GET /`: pass.
