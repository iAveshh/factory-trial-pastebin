# End to end: issue-161

`countLines` is not imported by the worker or the frontend, so no request to the app can exercise criteria 1 to 5. They were checked from the code and from zforge's own test run (`zforge-evidence/issue-161/test-output.txt`).

Smoke check of the running app only (not evidence for any criterion):

- `GET /`: 200
- `POST /` with `c=a`: 200, paste created
- `GET /XiF3`: 200, body `a`
- `GET /doc/api`: 200
- Screenshot of `/`: page renders (`review-e2e-1.png`)

| Criterion | End to end | Checked by |
|---|---|---|
| 1 | not exercisable | unit test, passed |
| 2 | not exercisable | unit test, passed |
| 3 | not exercisable | unit test, passed |
| 4 | not exercisable | unit test, passed |
| 5 | not exercisable | reading the test file and the test run |
