# Add a POST /api/text-length endpoint

## Why
People who paste text cannot see its length before saving, and the frontend has no cheap way to ask the server. Until now, a POST to this path would have created a paste.

## What changed
- New handler `worker/handlers/handleTextLength.ts`. It parses a JSON body `{"text": "<string>"}` and answers 200 with `{"length": n}`, using JSON and no-store headers.
- It answers 400 for a body that is not JSON or has no string `text`, and 413 for text over `MAX_TEXT_LENGTH` (10000). Exactly 10000 is accepted.
- `worker/index.ts` routes POST on the exact path `/api/text-length` to the handler. Other methods and paths behave as before.
- Tests in `worker/test/textLength.spec.ts`.

## How verified
The workflow ran `npm run test:factory` and `npm run check:factory`; both exited 0. The change was reviewed against the spec (`review.md`) and checked for security issues (`security.md`). The factory formats the change's files.
- AC1: worker/test/textLength.spec.ts, "POST /api/text-length returns the length as no-store JSON" - passed
- AC2: worker/test/textLength.spec.ts, "invalid JSON gives 400" - passed
- AC3: worker/test/textLength.spec.ts, "body %s gives 400" (`{}` and `{"text":5}`) - passed
- AC4: worker/test/textLength.spec.ts, "text over 10000 characters gives 413, exactly 10000 is accepted" - passed
- AC5: worker/test/textLength.spec.ts, "empty text has length 0" - passed
- AC6: worker/test/textLength.spec.ts, "other routes are unchanged" - passed
- AC7: worker/test/textLength.spec.ts, "body %s gives 400" (`{"text":null}` and `{"text":["a"]}`) - passed
- AC8: tests for AC1 to AC7 are in worker/test/ and pass in `npm run test:factory` - passed

Not verified: behaviour on a deployed worker, and very large request bodies.

## Risk and rollback
Low risk. The route is public and has no auth, like the other worker routes; it reads and stores nothing. The body is parsed whole before the length check, so memory use is bounded only by the platform request limit. A POST that creates a paste named `api/text-length` is no longer possible. Rollback: revert the change; no data or config is touched.

## Out of scope
Frontend changes, sign-in, storage, a configurable limit, counting code points or bytes (the length is in UTF-16 units), and changes to the existing routes.
