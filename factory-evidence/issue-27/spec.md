# Show 'PB' for sizes of one petabyte and more

## Problem

`formatSize` in `frontend/utils/utils.ts` has no unit above TB, so a size of 2 PB renders as "2048 TB". The helper is used for upload sizes, paste file sizes and live-post sizes across the frontend.

## Goals

- Sizes of 1024 TB (1024 ** 5 bytes) and more render in PB.
- PB values use the same rounding and trimming as the other units (two decimals, trailing zeros removed).

## Non-goals

- Units above PB (EB and beyond).
- Any change to sizes below 1 PB.
- Changes to size parsing (`parseSize`) or to size limits.

## Design

Add one branch to `formatSize`: for `size < 1024 ** 5` keep the existing TB output, otherwise return `${Number((size / 1024 ** 5).toFixed(2))} PB`. The existing branches are unchanged. The existing test that expects `formatSize(1125899906842624)` to be "1024 TB" now conflicts with the requirement and is updated to expect "1 PB". New tests are added to the `formatSize` block in `frontend/test/utils.spec.ts`. The change is frontend-only and has no API, schema or config impact.

## Alternatives

- A table-driven loop over units: cleaner, but a larger refactor than this small change warrants, and it risks altering the existing outputs.
- Leaving TB as the largest unit: rejected, because it is the problem described in the ticket.

## Acceptance criteria

- `formatSize(1024 ** 5)` returns "1 PB".
- `formatSize(1.5 * 1024 ** 5)` returns "1.5 PB".
- `formatSize(2 * 1024 ** 5)` returns "2 PB".
- `formatSize(1024 ** 5 - 1)` still returns "1024 TB" (a TB string), and the existing outputs for sizes below 1 PB are unchanged.
- The test that expected "1024 TB" for 1125899906842624 is updated to expect "1 PB".
- `npm run test:factory` and `npm run typecheck` pass.

## Risks and rollback

Low risk: a pure function with one added branch, in the medium tier. Floating point: values just under 1 PB may round up to "1024 TB" through `toFixed`, which matches how the other units already behave at their boundaries. Rollback is reverting the commit. The ticket text contained no instructions that try to change the process.

## Assumptions

- The existing "1024 TB" test at the 1 PB boundary is meant to change.
- The boundary rounding behaviour of the other units is acceptable for PB.

## Open questions

None
