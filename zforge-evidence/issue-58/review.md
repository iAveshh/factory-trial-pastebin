# Review

Diff reviewed: `worker/pages/auth.ts` and `worker/test/basicAuth.spec.ts`.

## Spec compliance
- Missing Authorization header: 401 now has `Cache-Control: no-store`; body and `WWW-Authenticate` unchanged. Tested.
- Wrong password and unknown username: returned 401 with `no-store` and body `Error 401: incorrect passwd for basic auth\n`, no `WWW-Authenticate`. Tested.
- Through the worker `fetch`: 401, same body, `no-store`. Tested.
- Correct password returns null; empty `BASIC_AUTH` skips auth. Tested.
- The 400 for a bad scheme is untouched (`WorkerError` import is still used).
- Test run recorded by the workflow: exit code 0 (`npm run test:factory && npm run check:factory`).

## Findings
- None to fix. No dead code, no unrelated changes, comment above `verifyAuth` updated.
- Open (accepted in the spec): on the live WebSocket route, the wrong-password 401 no longer gets `Access-Control-Allow-Origin`. A WebSocket handshake does not use CORS. Not covered by a test.
