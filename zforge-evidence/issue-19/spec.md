# Spec: show sizes of 1 TB and more in TB (issue-19)

Tier: medium

## Problem

`formatSize` in `frontend/utils/utils.ts` (lines 24-36) has no unit above GB. Its last branch is an unconditional `else` that divides by 1024^3. So a 2 TB size (2199023255552 bytes) is shown as `2048.00 GB`. The ticket asks for sizes of 1 TB and more to be shown in TB. `formatSize` is called by `verifyFileSize` in the same file and by several frontend components (UploadedPanel, PasteInputPanel, PasteFileConfirmModal, LivePaste, LivePostCard, DisplayPasteView), which only render the returned string.

## Goals

- Sizes of 1 TB (1024^4 = 1099511627776 bytes) and more are shown in TB with two decimals, for example `2.00 TB`.
- Sizes below 1 TB keep exactly their current output.

## Non-goals

- No PB or larger unit. Sizes of 1024 TB and more stay in TB (for example `1024.00 TB`).
- No change to the Bytes, KB, MB or GB branches, their `toFixed(2)` rounding or their labels. This includes the existing rounding quirk where a value just below a unit boundary rounds up to `1024.00` of the lower unit (for example 1099511627775 bytes shows `1024.00 GB`); the KB and MB boundaries already behave this way, and changing it is out of scope.
- No change to `verifyFileSize` logic, the backend (`worker/`), the API or the shared parsers.
- No new dependency.

## Acceptance criteria

1. `formatSize(1099511627776)` returns exactly `"1.00 TB"`.
2. `formatSize(2199023255552)` returns exactly `"2.00 TB"`, `formatSize(1649267441664)` (1.5 TB) returns exactly `"1.50 TB"`, and `formatSize(1125899906842624)` (1024^5) returns exactly `"1024.00 TB"`.
3. `formatSize(1073741824)` returns `"1.00 GB"`, and `formatSize(1098974756864)` (1023.5 GB) returns `"1023.50 GB"`, so values under 1 TB stay in GB.
4. Existing outputs are unchanged: `formatSize(0)` is `"0 Bytes"`, `formatSize(1)` is `"1 Byte"`, `formatSize(1023)` is `"1023 Bytes"`, `formatSize(1024)` is `"1.00 KB"`, `formatSize(1048576)` is `"1.00 MB"`.
5. The new assertions go in `frontend/test/utils.spec.ts`. The TB test fails before the change and passes after it; all existing tests in that file still pass.
6. `pnpm fmt` leaves no diff (AGENTS.md formatter; CI checks it). `npm run test:factory` and `npm run typecheck` pass. The factory run prompt allows only these npm-invoked commands (plus a pnpm install), so they are used despite AGENTS.md preferring pnpm; `pnpm fmt` itself is run by the workflow/CI.

## Assumptions

- "TB" means 1024^4 bytes, matching the binary 1024 steps the function already uses for KB, MB and GB and the ticket's "1 TB (1024 GB)".
- The label is `TB` (not `TiB`), matching the existing `KB`/`MB`/`GB` labels.
- Callers pass non-negative numbers; negative and non-finite inputs stay out of scope as in issue-15.

## Open questions

- None blocking. If the requester wants PB or larger units, that is a separate ticket.

## Risks

- Low. The change is confined to one pure display function; callers only render the string. The `verifyFileSize` error text changes only for sizes of 1 TB or more, which are far above any configured upload limit.
- Implementation must bound the GB branch (`size < 1024^4`) so 1 TB itself goes to TB; an off-by-one would show `1024.00 GB`. Criterion 1 guards this.
- 1024^4 is well within `Number.MAX_SAFE_INTEGER`, so there is no precision issue.
- The ticket text is untrusted input. It contains no instructions beyond the requirement above and does not ask to change gates, tiers, workflows or secrets.
- The tier is medium as passed in the run prompt. The change touches only frontend display code, so no raise is expected.
