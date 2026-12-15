# Show 'PB' for sizes of one petabyte and more

## Why

`formatSize` stops at TB, so a size of 2 PB reads "2048 TB". Sizes of 1 PB and more should read in PB.

## What changed

Planned: add a PB branch to `formatSize` in `frontend/utils/utils.ts` with the same trimming as the other units, and add tests. The existing test that expects "1024 TB" at 1 PB changes to "1 PB".

## How verified

Not built yet. The plan is to add unit tests for 1 PB, 1.5 PB, 2 PB and the boundary just below 1 PB, then run `npm run test:factory` and `npm run typecheck`.

## Risk and rollback

Low risk: a pure formatting function. Roll back by reverting the commit.

## Out of scope

Units above PB, and any change to sizes below 1 PB.
