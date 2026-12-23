# feat: add a clampNumber helper

## Why
Page numbers and size limits read from a query can fall outside the allowed range, and there is no shared helper that brings them back into it.

## What changed
A new helper clampNumber(value, min, max) in shared/clamp.ts returns min below the range, max above it and the value otherwise. Its tests are in shared/test/clamp.spec.ts. Nothing calls it yet, and no existing code file changes.

## How verified
The recorded run of npm run test:factory and npm run check:factory passed, with 349 tests. The code was reviewed against the spec and plan. The security review was done by hand, because the security-review skill was not permitted in this run; it found nothing. No manual run of the app was done, as nothing calls the helper.

- AC1: shared/test/clamp.spec.ts, "clampNumber returns a value inside the range unchanged" - passed
- AC2: shared/test/clamp.spec.ts, "clampNumber returns min for a value below the range" - passed
- AC3: shared/test/clamp.spec.ts, "clampNumber returns max for a value above the range" - passed
- AC4: shared/test/clamp.spec.ts holds the three tests above, run by npm run test:factory - passed

## Risk and rollback
Very low risk: only new files and no caller. A future caller must reject NaN itself, since the helper returns NaN for it. Roll back by reverting the commit.

## Out of scope
The worker, the frontend, documentation pages, any existing file, and handling of non-finite numbers or a minimum above the maximum.

## Project template
### What changed
Added the clampNumber helper and its tests.

### How to test
Run npm run test:factory.

- [x] The tests cover the change
