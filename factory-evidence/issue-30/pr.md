# Show PB for sizes of one petabyte and more

## Why

`formatSize` stopped at TB, so a size of 2 PB read "2048 TB". Users should see PB for very large sizes.

## What changed

In `frontend/utils/utils.ts`, the TB branch of `formatSize` is now bounded at 1024^5 bytes. A new final branch formats larger sizes in PB with the same `Number(toFixed(2))` rounding, so trailing zeros are trimmed. Sizes below 1 PB are unchanged.

In `frontend/test/utils.spec.ts`, the old assertion that 1024^5 bytes is "1024 TB" now expects "1 PB". New cases cover exactly 1 PB, 1.5 PB, and 1024^5 - 1 staying at "1024 TB".

## How verified

- `npm run test:factory`: 35 test files and 290 tests passed.
- `npm run typecheck`: exit 0.
- Diff review against each acceptance criterion in the spec, plus a security review: no findings.
- A reviewer subagent approved the change at the pre-done checkpoint.
- Not verified: the change was not run in a browser. The behaviour is covered only by unit tests of the helper.

## Risk and rollback

Low risk: this is a display-only helper with no auth, storage or data effects. Only the label for sizes of 1 PB and above changes. Roll back by reverting the commit.

## Out of scope

Units above PB, and changes to callers of `formatSize` or to `verifyFileSize`.
