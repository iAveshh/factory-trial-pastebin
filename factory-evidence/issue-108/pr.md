# feat: add maskDbUrl to hide database URL passwords in logs

## Why

Log lines that mention the test database must not show its password, and there was no helper to hide it.

## What changed

Added `shared/maskDbUrl.ts` exporting `maskDbUrl(url)`. It replaces the URL password with `***` and keeps user, host, port, path and query. A URL without a password is returned unchanged. Input that is not a URL gives `<invalid url>` without echoing the input. It uses only the built-in `URL`. Added `shared/test/maskDbUrl.spec.ts`. No callers are wired up yet.

## How verified

`npm run test:factory` (41 files, 352 tests) and `npm run check:factory` passed after the latest merge of the base branch, including the new spec in the `Shared` vitest project. Security review done. Not verified: behaviour in real log output, because the helper has no callers yet.

- AC1: shared/test/maskDbUrl.spec.ts, "masks the password in the ticket example" - passed
- AC2: shared/test/maskDbUrl.spec.ts, "returns %s unchanged when there is no password" - passed
- AC3: shared/test/maskDbUrl.spec.ts, "returns a placeholder for invalid input %j" - passed
- AC4: shared/test/maskDbUrl.spec.ts, "keeps user, host, port, path and query" - passed
- AC5: manual check of the diff: no import in shared/maskDbUrl.ts, package.json unchanged - passed
- AC6: shared/test/maskDbUrl.spec.ts exists and passes in the Shared project - passed
- AC7: manual check of the diff: no file in worker/ or frontend/ changed - passed

## Risk and rollback

Low: one new pure function with no callers. Multi-host URLs come back as `<invalid url>`, which is safe. Known gaps to weigh before using it in logging: a string without `//` such as `user:pass@host:5432/db`, a `jdbc:` URL, and a `?password=` query parameter come back with the secret visible. The approved spec accepts these. Roll back by deleting the two new files.

## Out of scope

Anything in `worker/` or `frontend/`, wiring the helper into existing log calls, and masking secrets other than the URL password.

## Project template

### What changed

A `maskDbUrl` helper in `shared/` that hides the password of a database URL, with tests.

### How to test

Run `npm run test:factory`.

- [x] The tests cover the change
