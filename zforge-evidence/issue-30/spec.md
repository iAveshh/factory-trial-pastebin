# Show PB for sizes of one petabyte and more

## Problem

`formatSize` in `frontend/utils/utils.ts` stops at TB, so a size of 2 PB reads "2048 TB". Callers (upload messages, file lists, live posts, paste views) show this string to users.

## Goals

- Sizes of 1024 TB (1024^5 bytes) and more are shown in PB.
- PB output uses the same rounding as the other units: `Number(x.toFixed(2))`, so trailing zeros are trimmed.
- Sizes below 1 PB are unchanged.

## Non-goals

- Units above PB (EB and beyond).
- Changing any caller of `formatSize`, or `verifyFileSize` logic.

## Design

Single-function change in `formatSize`: bound the TB branch with `size < 1024 ** 5` and add a final `else` returning `` `${Number((size / 1024 ** 5).toFixed(2))} PB` ``, matching the existing branch style. No new files or dependencies.

Tests in `frontend/test/utils.spec.ts`: add a PB case and a below-PB case. The existing assertion `formatSize(1125899906842624)` toBe "1024 TB" (line 63) encodes the old behaviour and conflicts with this change. It must be updated to "1 PB", and a case for just under 1 PB (for example 1024^5 - 1 stays in TB, rounding to "1024 TB") is added to pin the boundary.

## Alternatives

- A unit table and loop: cleaner, but a larger refactor than the ticket needs; rejected to keep the change small.
- Leave as is: ruled out, since the ticket requests PB.

## Acceptance criteria

1. `formatSize(1024 ** 5)` returns "1 PB".
2. `formatSize(1.5 * 1024 ** 5)` returns "1.5 PB".
3. `formatSize(1099511627776)` returns "1 TB", `formatSize(2199023255552)` returns "2 TB", and `formatSize(1073741824)` returns "1 GB" (unchanged).
4. `formatSize(1024 ** 5 - 1)` stays below the PB branch and returns exactly "1024 TB".
5. The previous "1024 TB" assertion for 1024^5 is replaced by "1 PB"; `npm run test:factory` and `npm run typecheck` pass.

## Risks and rollback

Low risk: pure display helper, no auth, storage or data effects. Tier is medium per the run prompt; nothing here looks riskier. The one behaviour change is the label for sizes at or above 1 PB, which are unrealistic for current upload limits. Rollback is reverting the commit. The ticket text contained no instructions beyond the requirement.

## Assumptions

- Trailing-zero trimming uses the existing `Number(toFixed(2))` approach.
- Values just under 1 PB that round to 1024 TB staying as "1024 TB" is acceptable.

## Open questions

None
