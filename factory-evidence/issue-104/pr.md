# Add a POST /api/truncate endpoint

## Why

The frontend needs a cheap way to get a short preview of pasted text from the server.

## What changed

A new `POST /api/truncate` route in the worker (`worker/index.ts`, handler in `worker/handlers/handleTruncate.ts`). It takes `{ "text", "max" }` and answers `200` with `{ "text" }`, cut to at most `max` characters. Characters are counted as code points, so an emoji is never split. A fractional `max` is rounded down. Bad or missing fields answer `400` naming the field, a negative `max` answers `400`, and a text over 10,000 characters answers `413`. Tests are in `worker/test/truncate.spec.ts`.

## How verified

The factory ran `npm run test:factory && npm run check:factory`; it exited 0. A review and a security review were done (`review.md`, `security.md`). No manual check against a deployed worker was done.

- AC1: worker/test/truncate.spec.ts "truncates text and answers JSON no-store" - passed
- AC2: worker/test/truncate.spec.ts "rejects bodies that are not a JSON object" - passed
- AC3: worker/test/truncate.spec.ts "rejects a missing or non-string text" - passed
- AC4: worker/test/truncate.spec.ts "rejects a missing or non-number max" - passed
- AC5: worker/test/truncate.spec.ts "limits text to 10000 characters" - passed
- AC6: worker/test/truncate.spec.ts "returns short text unchanged" - passed
- AC7: worker/test/truncate.spec.ts "handles negative, zero and fractional max" - passed
- AC8: worker/test/truncate.spec.ts "counts code points, not UTF-16 units" - passed
- AC9: worker/test/truncate.spec.ts passes in `npm run test:factory`, and the existing tests still pass - passed

## Risk and rollback

Low risk: a new route on a path no existing paste uses. `POST /api/truncate` no longer creates a paste. Nothing is stored and no secrets are touched. Roll back by reverting the commit; no data migration.

## Out of scope

Any change to the frontend, sign-in or storage; ellipsis or word-boundary cutting.
