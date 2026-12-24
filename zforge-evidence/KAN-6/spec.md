# Show the paste size in KB above 1024 bytes (KAN-6, KAN-6)

## Problem

Large pastes show a long, hard-to-read byte count. The ticket asks that pastes of 1024 bytes or more show their size in KB with one decimal. Today `formatSize` in `frontend/utils/utils.ts` already switches to KB at 1024 bytes, but it prints up to two decimals and drops trailing zeros (2048 bytes gives "2 KB"). No UI text reads "Size: ...".

## Goals

- A size of 1024 bytes or more and below 1 MiB renders as KB with exactly one decimal (2048 bytes gives "2.0 KB").
- The paste view shows the size with a "Size: " prefix, so a 2048-byte paste reads "Size: 2.0 KB".

## Non-goals

- No change to byte formatting below 1024 bytes, or to MB, GB and TB formatting.
- No backend, API, storage or encryption changes.
- No other UI changes (the ticket says "No other changes").

## Design

Frontend only (`frontend/utils/utils.ts`, `frontend/pages/DisplayPasteView.tsx`).

- In `formatSize`, change the KB branch from `Number((size / 1024).toFixed(2))` to `(size / 1024).toFixed(1)`. The other branches stay as they are.
- In `DisplayPasteView`, show a line `Size: ${formatSize(size)}` for every paste kind the view renders (text, file, media, pending download), using the paste's byte size. Existing `(${formatSize(...)})` suffixes beside file names stay as they are, so a text paste, which shows no size today, gains the line too. The plan pins the exact markup.
- Other `formatSize` call sites change only through the shared formatter: `verifyFileSize` error text in `utils.ts` (used by `PasteInputPanel.tsx`), `LivePostCard.tsx` ("Too large to display (...)") and `LivePaste.tsx` ("Too large (max ...)"). The plan checks `LIVE_MAX_BODY_BYTES` and the existing tests for strings that change.
- Tests: update any existing `formatSize` expectations for the KB range, add a unit test that `formatSize(2048)` is "2.0 KB" and `formatSize(1023)` is "1023 Bytes", and add a render test that a 2048-byte paste shows "Size: 2.0 KB".

## Alternatives

- Change only `formatSize`, with no "Size:" label. Rejected: the acceptance criterion names the exact string "Size: 2.0 KB".
- Add a new formatter just for the paste view and leave `formatSize` alone. Rejected: this gives two KB formats in one UI. The live-paste limit message ("Too large (max ...)") uses `formatSize` too, but its text may change by one decimal if the limit is a round KB value, which is cosmetic.

## Acceptance criteria

- `formatSize(2048)` returns "2.0 KB".
- `formatSize(1024)` returns "1.0 KB" and `formatSize(1536)` returns "1.5 KB".
- `formatSize(1023)` returns "1023 Bytes".
- Sizes of 1 MiB or more still format as MB, GB or TB as before.
- A paste of 2048 bytes displayed in the paste view shows the text "Size: 2.0 KB".
- Existing tests pass, with KB expectations updated to one decimal (`frontend/test/utils.spec.ts` asserts "1 KB" and "1.5 KB" today).

## Risks and rollback

- Other call sites of `formatSize` (file names, media info, live-paste limit) also change from two decimals to one in the KB range. This is cosmetic.
- Rounding to one decimal can show "1024.0 KB" for sizes just under 1 MiB (for example 1048575 bytes). This is acceptable and noted; the plan may carry it to MB if it stays small.
- The tier (medium) looks right: a small frontend change with no security or data impact.
- Rollback: revert the commit. No data or migration is involved.

## Assumptions

- "Size: " is a label added in the paste view; no such label exists today.
- The one-decimal KB format applies everywhere `formatSize` is used, not only in the paste view.
- KB means 1024 bytes, as in the existing code.

## Open questions

- Should text pastes, which show no size today, get the "Size:" line? The spec assumes yes, for every paste kind, so the criterion holds for any 2048-byte paste.
