# End to end: issue-149

`truncateForLog` has no caller and no route (a repository search finds it only in its own file and test), so no request to the app can run it. One smoke request was sent; it applies to all four criteria and proves none of them.

- Smoke check: `review http GET /` returned HTTP 200 with the index page. Pass.
- AC1: not exercisable end to end. Checked by the code and the trusted test run (`factory-evidence/issue-149/test-output.txt`).
- AC2: not exercisable end to end. Checked the same way.
- AC3: not exercisable end to end. Checked the same way.
- AC4: a test-run criterion, not an app behaviour. The trusted test run shows the 3 tests passed.

No screenshots were taken. The counts in `e2e.json` cover the smoke check only.
