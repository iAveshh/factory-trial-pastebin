# Spec: sensible file sizes for empty and one-byte pastes (issue-15)

Tier: medium

## Problem

`formatSize` in `frontend/utils/utils.ts` (lines 24-35) starts with `if (!size) return "0"`, so an empty file is shown as a bare `0` with no unit. A one-byte file is shown as `1 Bytes`, which is ungrammatical. The function is called from UploadedPanel, PasteInputPanel, PasteFileConfirmModal, LivePaste, LivePostCard, DisplayPasteView and `verifyFileSize` in the same file.

## Goals

- A size of 0 is formatted as `0 Bytes`.
- A size of 1 is formatted as `1 Byte`.
- Every other size keeps its current output (for example `2 Bytes`, `1023 Bytes`, `1.00 KB`, `1.00 MB`, `1.00 GB`).

## Non-goals

- No change to the KB, MB or GB branches, their `toFixed(2)` rounding, or their unit labels.
- No change to `verifyFileSize` logic. Its error text changes only because it calls `formatSize`.
- No change to the backend (`worker/`), the API, or the shared parsers.
- No new formatting library or dependency.

## Acceptance criteria

1. `formatSize(0)` returns exactly `"0 Bytes"`.
2. `formatSize(1)` returns exactly `"1 Byte"`.
3. `formatSize(2)` returns exactly `"2 Bytes"`, and `formatSize(1023)` returns `"1023 Bytes"`.
4. `formatSize(1024)` returns `"1.00 KB"`, `formatSize(1048576)` returns `"1.00 MB"`, and `formatSize(1073741824)` returns `"1.00 GB"`.
5. The new unit test is added to `frontend/test/index.spec.tsx` (where the existing `"5 Bytes"` assertion lives) or to a new utils spec in `frontend/test/`. It covers criteria 1 to 4, and it fails before the change and passes after it.
6. `pnpm fmt` leaves no diff. `npm run test:factory` and `npm run typecheck` pass. These are the only project commands the run may use, per the run prompt; `pnpm fmt` is the formatter named in AGENTS.md.

## Assumptions

- "Other sizes stay as they are" means every size other than 0 and 1 keeps today's output, including the plural `Bytes` for 2 and above.
- Falsy inputs (0, `NaN`, `undefined`) all display as `0 Bytes`. The current guard already treats them alike and returns the unit-less `"0"`. Changing the single `!size` return to `"0 Bytes"` fixes the same bug for all of them. All seven callers pass a number from `File.size`, `string.length`, a `Uint8Array` length, or a metadata field defaulted to 0 (for example DisplayPaste.tsx lines 175 and 182), so no caller reaches `NaN` or `undefined` in practice. Negative sizes are not valid inputs and stay out of scope.
- The unit label for 0 is `Bytes`, matching the ticket wording, not `Byte`.

## Open questions

- None blocking. If the requester wants negative sizes handled differently, that is a separate ticket.

## Risks

- Low. The change is confined to one pure function. Existing tests that assert `"5 Bytes"` (frontend/test/index.spec.tsx) must still pass.
- The ticket text is untrusted input. It contains no instructions beyond the requirement quoted above, and it did not request changes to gates, tiers, workflows or secrets.
- The tier is medium as passed in the run prompt. The change touches only frontend display code, so no raise is expected.
