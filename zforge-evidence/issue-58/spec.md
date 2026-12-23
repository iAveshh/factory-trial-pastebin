# Never cache a failed sign-in (issue-58, #58)

## Problem
The basic-auth check in `worker/pages/auth.ts` answers a failed sign-in with a 401 that has no `Cache-Control` header, so a shared proxy may store it. There are two 401 paths. A missing `Authorization` header returns a `Response` with `WWW-Authenticate`. A wrong username or password throws `WorkerError(401, "incorrect passwd for basic auth")`, which `worker/index.ts` turns into a plain `Error 401: ...` response with no cache header.

## Goals
- Every 401 produced by `verifyAuth` carries `Cache-Control: no-store`.
- Status, body and `WWW-Authenticate` of both 401 answers stay as they are.

## Non-goals
- How passwords are checked (bcrypt compare, username lookup).
- Any other route or error response, including the 400 for a bad authentication scheme.
- Changes to `WorkerError`, the global error handler in `worker/index.ts`, or CORS handling.

## Design
Keep the change inside `worker/pages/auth.ts`.
- Missing header: add `"Cache-Control": "no-store"` to the existing response headers.
- Wrong credentials: stop throwing. Return `new Response("Error 401: incorrect passwd for basic auth\n", { status: 401, headers: { "Cache-Control": "no-store" } })`. The status and body are the ones the global handler produces today. No `WWW-Authenticate` is added, because it is not there today.
- All callers (`handleWrite.ts`, `handleRead.ts` x3, `live.ts`) already return a non-null `verifyAuth` result unchanged, so they need no edit. `index.ts` still sets `Access-Control-Allow-Origin` on the returned response, as it does for the thrown error path today, except on the live WebSocket route, where the 401 now lacks that header (it was added by `corsWrapResponse` before).
- Update the comment above `verifyAuth` ("throw WorkerError if auth failed") to say it returns the 401 response.
- Tests: new unit tests for `verifyAuth` covering a missing header and a wrong password, asserting 401, the `Cache-Control: no-store` header, the body, and `WWW-Authenticate` present for the missing case only. They go next to the existing worker tests.

## Alternatives
- Add an optional `headers` field to `WorkerError` and have `index.ts` apply it. This keeps the throw and the CORS wrapping in place, but changes shared code used by every route, which the ticket's scope excludes.
- Set `no-store` on every 401 in `index.ts`. This would also cover other routes, which the ticket puts out of scope.

## Acceptance criteria
- `verifyAuth` with auth configured and no `Authorization` header returns a 401 response with `Cache-Control: no-store`, body `HTTP basic auth is required`, and `WWW-Authenticate: Basic [REDACTED]"UTF-8"`.
- `verifyAuth` with a wrong password, or an unknown username, returns a 401 response with `Cache-Control: no-store` and body `Error 401: incorrect passwd for basic auth\n`.
- Through the worker's `fetch`, a request with a wrong password still gets status 401 and that body, now with `no-store`.
- A correct password still returns `null`; with empty `BASIC_AUTH` auth is skipped.
- All existing tests pass, and `pnpm fmt` leaves the files unchanged.

## Risks and rollback
- Tier is medium and the change touches an authentication path. The risk is small: the check logic is unchanged and only the way the 401 is delivered changes.
- Behaviour difference: on the live WebSocket route a wrong-password 401 no longer gets `Access-Control-Allow-Origin: *`. A WebSocket handshake does not use CORS, so no client impact is expected; the test through `fetch` covers the normal routes.
- Rollback: revert the single commit; no data or config migration.
- The ticket text contained no instructions to act on beyond the requirements above.

## Assumptions
- "Every 401 answer of the basic-auth check" means the two 401 paths in `verifyAuth`; the 400 for a non-Basic scheme is not a 401 and stays unchanged.
- Returning the response instead of throwing is acceptable, since the observable status and body are identical.

## Open questions
None
