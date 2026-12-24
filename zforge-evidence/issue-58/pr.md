# Never cache a failed sign-in

## Why
A failed basic-auth sign-in answered 401 without a cache header, so a shared proxy could store it. Every 401 from the basic-auth check should say `Cache-Control: no-store`.

## What changed
In `worker/pages/auth.ts`, `verifyAuth` now sends `Cache-Control: no-store` on both 401 answers. The missing-header answer keeps its body and `WWW-Authenticate`. The wrong-password or unknown-user answer is now returned instead of thrown, with the same status and body as before (`Error 401: incorrect passwd for basic auth`) and no `WWW-Authenticate`. The comment above `verifyAuth` is updated. New tests in `worker/test/basicAuth.spec.ts` cover the missing header, wrong password, unknown username, correct password, empty `BASIC_AUTH`, and a wrong password through the worker `fetch`.

## How verified
The workflow ran `npm run test:factory && npm run check:factory` after the build and it exited 0. The diff was reviewed against the spec, a security review was done, and an independent reviewer approved. Not verified: the live WebSocket route has no test. There, a wrong-password 401 no longer gets `Access-Control-Allow-Origin`; a WebSocket handshake does not use CORS, so no client impact is expected.

## Risk and rollback
Small, in an authentication path. The credential check is unchanged; only how the 401 is delivered changes. Roll back by reverting the commit; no data or config migration.

## Out of scope
How passwords are checked, the 400 for a bad authentication scheme, other routes and error responses, `WorkerError`, the global error handler and CORS handling.
