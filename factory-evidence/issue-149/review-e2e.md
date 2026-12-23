# End to end (issue-149)

`truncateForLog` has no caller, so no request or page reaches it. Criteria 1 to 4 were checked in the code and in the factory's trusted test output, not through the app.

- Criterion 1: not reachable through the app. Test passed in `test-output.txt`.
- Criterion 2: not reachable through the app. Test passed in `test-output.txt`.
- Criterion 3: not reachable through the app. Test passed in `test-output.txt`.
- Criterion 4: not an app behaviour. `shared/test/truncate.spec.ts` passed (4 tests).

Smoke check that the app still works (pass):

- `GET /` returned 200.
- `HEAD /` returned 200.
- `GET /doc/api` returned 200.
- `GET /nonexistentpaste` returned 404 with a clear message.
- Screenshot of `/`: the page renders (`review-e2e-1.png`).
