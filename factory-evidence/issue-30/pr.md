# Show PB for sizes of one petabyte and more

## Why

`formatSize` stops at TB, so 2 PB reads "2048 TB". Users should see PB for very large sizes.

## What changed

Planned: in `frontend/utils/utils.ts`, bound the TB branch of `formatSize` at 1024^5 and add a PB branch with the same trailing-zero trimming. Update `frontend/test/utils.spec.ts`: add PB cases and change the old "1024 TB" assertion to "1 PB".

## How verified

Not built yet. The plan is to add tests first, then run `npm run test:factory` and `npm run typecheck`.

## Risk and rollback

Low: a display-only helper. Roll back by reverting the commit.

## Out of scope

Units above PB, and changes to callers of `formatSize`.
