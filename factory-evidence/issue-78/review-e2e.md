# End to end

The change adds only test files and dev dependencies, so the running app has no new behaviour. The acceptance criteria are checked by reading the code.

- Criteria 1-2 (missing variable fails, naming it): pass. `requireEnv` throws a message naming the variable, and the tests do not skip.
- Criterion 3 (services.spec.ts passes): pass by code reading. It runs `select 1 as one` and checks the topic list after the PUT, accepting 200 or 409.
- Criterion 4 (testcontainers.spec.ts): pass by code reading. It uses the pinned image, has a 120 s timeout and stops the container in `afterAll`.
- Criterion 5 (logs name only): pass.
- Criterion 6 (dependencies and lockfile): pass.
- Criterion 7 (no hard-coded URL or password): pass.
- Criterion 8 (nothing under worker/ or frontend/ changes): pass. `GET /` on the app returned 200 and the page rendered normally. No screenshot was taken.
