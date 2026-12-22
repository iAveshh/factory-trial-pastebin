# End to end, issue-108

The app was running. `GET /` returned 200 and the home page renders (`review-e2e-1.png`). `maskDbUrl` has no caller, so no route reaches it: criteria 1 to 4 and 6 were checked against the code and the factory's trusted test output, not through the app.

1. Masks the ticket example: pass (test output, Shared project).
2. URL without a password unchanged: pass (test output).
3. Invalid input gives `<invalid url>`: pass (test output).
4. User, host, port, path and query kept: pass (test output).
5. Built-ins only, no new dependency: pass (code and changed files).
6. Spec exists and passes in `Shared`: pass (test output, 14 tests).
7. No `worker/` or `frontend/` change: pass (changed files; `review-e2e-1.png`).
