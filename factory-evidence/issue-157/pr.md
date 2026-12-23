# feat: add a clampNumber helper

## Why
Page numbers and size limits read from a query can fall outside the allowed range, and there is no shared helper that brings them back into it.

## What changed
Planned: a new `clampNumber(value, min, max)` helper in `shared/clamp.ts` with tests in `shared/test/clamp.spec.ts`. Nothing calls it yet.

## How verified
Not built yet. The plan is to write the tests for AC1 to AC3 first, then run `npm run test:factory` and `npm run check:factory`.

## Risk and rollback
Very low risk: only new files and no caller. Roll back by reverting the commit.

## Out of scope
The worker, the frontend, documentation pages, any existing file, and handling of non-finite numbers or a minimum above the maximum.
