# End to end

The change is a test-only file with no app behaviour. I sent `GET /` to the running app, which returned 200. I checked the criteria against the diff, since the app cannot exercise them.

1. Node built-ins only, no package change: pass (diff).
2. Missing variable fails and the test is never skipped: FAIL. The live test is skipped when CI=true and FACTORY_DB_HOST is unset (finding f-1).
3. SSLRequest bytes and N or S accepted: pass (stub test).
4. Other answers fail: pass.
5. 10 second timeout message: pass.
6. One log line, no values: pass.
7. `npm run test:factory` passes: not rerun by this review.
8. Nothing under worker/ or frontend/ changed: pass.
