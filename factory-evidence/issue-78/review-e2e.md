# End to end

The change adds only tests and dev dependencies; no app behaviour changes. I sent `GET /` to the running app: 200, page renders (pass, confirms the app is up and unaffected).

Criteria 1-7 concern test files and `package.json`. I checked them by reading the code, not through the app:
1. services.spec.ts Postgres test uses `requireEnv("FACTORY_DB_URL")`, which throws naming the variable: pass (by code reading).
2. Pub/Sub test uses `requireEnv("FACTORY_EVENTS_PUBSUB_HOST")`: pass (by code reading).
3. Select 1 and topic list checks present: pass (by code reading).
4. testcontainers.spec.ts uses the pinned image and 120 s timeouts and stops the container: pass (by code reading).
5. Logs name variables only: pass.
6. Dev dependencies and lockfile updated: pass.
7. No hard-coded URL or password: pass.
8. Nothing under worker/ or frontend/ changed: pass.

I ran no tests. No screenshots taken.
