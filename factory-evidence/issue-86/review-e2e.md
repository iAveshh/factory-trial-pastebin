# End to end

The change is one test file (`shared/test/dbping.spec.ts`) with no runtime behaviour. The running app is unaffected by it. I sent `GET /` through `review http` and got 200, which shows the app is up and nothing under `worker/` or `frontend/` changed.

Criteria (checked by reading the diff; there is nothing in the app to exercise):

1. Imports only node:net and vitest: pass.
2. Missing or empty variables fail with a message naming the variable: pass.
3. Sends the 8-byte SSLRequest and accepts N or S: pass.
4. Any other answer fails: pass.
5. Timeout message: pass.
6. One log line naming variables only, with no values: pass.
7. `npm run test:factory` includes the test: not run by me; CI reports green.
8. No file under `worker/` or `frontend/` changes: pass (only one changed file).
