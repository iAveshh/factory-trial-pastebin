# E2E review

The change adds only tests and dev dependencies, so the running app is unchanged. I sent `GET /` (200, home page renders) and took `review-e2e-1.png` to confirm the app is up. The criteria were checked against the code and the trusted test output.

- AC1: pass. `requireEnv` throws with the variable name, no skip.
- AC2: pass. Same helper, applied to `FACTORY_EVENTS_PUBSUB_HOST`.
- AC3: pass. services.spec.ts passed in test-output.txt (3 tests).
- AC4: pass. testcontainers.spec.ts passed; the timeouts are 120 s.
- AC5: pass. The log lines hold names only.
- AC6: pass. The dev dependencies and lockfile are updated.
- AC7: pass. No hard-coded password or URL.
- AC8: pass. Only 4 files changed, none under worker/ or frontend/ (GET / returned 200, screenshot review-e2e-1.png).

The spec's "Open questions" section reads "None.", so no decision finding was raised.
