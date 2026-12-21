# End to end

The change is a test-only file (`shared/test/dbping.spec.ts`) with no runtime behaviour. I sent `GET /` to the running app, and it returned 200. The app is unaffected by the change.

Criteria checked against the diff:

1. Imports only `node:net` and vitest, with no package changes: pass.
2. A missing or empty variable fails naming it, with no skip: pass.
3. The 8-byte SSLRequest is sent and N or S is accepted: pass.
4. Any other answer fails: pass.
5. The 10 s timeout message is present: pass.
6. One log line names the variables only: pass.
7. Nothing under `worker/` or `frontend/` changes: pass.

I did not run `npm run test:factory` in this review, so I did not check the rest of criterion 7.
