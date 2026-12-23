# feat: add a clampNumber helper

## Why
Page numbers and size limits read from a query can fall outside the allowed range, and there is no shared helper that brings them back into it.

## What changed
A new helper clampNumber(value, min, max) in shared/clamp.ts returns min below the range, max above it and the value otherwise. It has a JSDoc comment with an example call. Its tests are in shared/test/clamp.spec.ts, including one that checks the example's stated result. Nothing calls the helper yet, and no existing code file changes.

## How verified
npm run test:factory passed with 350 tests and npm run check:factory passed. The diff was reviewed against the spec and plan. The security review was done by hand and found nothing. The helper was not exercised through the app, as nothing calls it.

- AC1: shared/test/clamp.spec.ts, "clampNumber returns a value inside the range unchanged" - passed
- AC2: shared/test/clamp.spec.ts, "clampNumber returns min for a value below the range" - passed
- AC3: shared/test/clamp.spec.ts, "clampNumber returns max for a value above the range" - passed
- AC4: shared/test/clamp.spec.ts holds the tests for the three cases above, run by npm run test:factory - passed

## Risk and rollback
Very low risk: only new files and no caller. A future caller must reject NaN itself, since the helper returns NaN for it. Roll back by reverting the commits.

## Out of scope
The worker, the frontend, documentation pages, any existing file, and handling of non-finite numbers or a minimum above the maximum.

## Project template
### What changed
Added the clampNumber helper with a JSDoc example and its tests.

### How to test
Run npm run test:factory.

- [x] The tests cover the change
