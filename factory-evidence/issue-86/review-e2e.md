# End to end

The change is one test file (`shared/test/dbping.spec.ts`) with no production code, so the running app has no behaviour to exercise. I sent `GET /` to the app (200 OK) to confirm it is up and that the change does not affect it. I checked each criterion against the diff.

1. Imports only `node:net` and vitest; no package or lockfile change in the diff: pass.
2. Missing or empty `FACTORY_DB_HOST` or `FACTORY_DB_PORT` fails with the variable named, and the test is never skipped: pass.
3. Sends the 8-byte SSLRequest and accepts `N` or `S`: pass (the stub test compares the bytes received).
4. Any other byte or a multi-byte answer fails: pass.
5. No answer produces the "within 10 seconds" message, with a 15 s vitest timeout: pass.
6. One log line naming the variables only; messages leak no values: pass.
7. `npm run test:factory` includes the new test: pass (the file is under `shared/test/`). I did not run it in this stage.
8. No change under `worker/` or `frontend/`: pass.
