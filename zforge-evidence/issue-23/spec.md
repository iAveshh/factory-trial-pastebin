# Trim trailing zeros in formatted sizes

## Problem
`formatSize` in `frontend/utils/utils.ts` always prints two decimals for KB, MB, GB and TB, so sizes read "1.50 KB" or "2.00 MB". The trailing zeros add noise in the upload error message (`verifyFileSize`) and in the file lists and labels that call `formatSize`.

## Goals
- Sizes show at most two decimals with trailing zeros removed: "1.5 KB", "2 MB", "1.25 GB".
- Byte outputs ("0 Bytes", "1 Byte", "500 Bytes") stay as they are.

## Non-goals
- Changing units or the byte thresholds.
- Changing any caller of `formatSize`.

## Design
Frontend-only change in `formatSize`. Keep the existing branching and thresholds. For the KB, MB, GB and TB branches, round with `toFixed(2)` and then drop trailing zeros and a dangling decimal point, for example by converting with `Number(x.toFixed(2))` and interpolating it into the string. The rounding is unchanged, so 1100 bytes gives "1.07 KB". Update the existing assertions in `frontend/test/utils.spec.ts` that expect the old form ("1.00 KB" becomes "1 KB", "1023.50 GB" becomes "1023.5 GB", and so on) and add the new acceptance cases. All callers (`PasteFileConfirmModal`, `LivePostCard`, `DisplayPasteView`, `PasteInputPanel`, `LivePaste`, `UploadedPanel`, `verifyFileSize`) pick up the change with no edits.

## Alternatives
- Regex strip (`replace(/\.?0+$/, "")`) on the `toFixed` string: works but is easier to get wrong (it must not strip zeros from integers like "100"); the numeric conversion is simpler.
- `Intl.NumberFormat` with `maximumFractionDigits: 2`: adds locale-dependent output (grouping, decimal comma) that the ticket does not ask for.

## Acceptance criteria
- `formatSize(1536)` returns "1.5 KB".
- `formatSize(2 * 1024 * 1024)` returns "2 MB".
- `formatSize(1.25 * 1024 ** 3)` returns "1.25 GB".
- `formatSize(1100)` returns "1.07 KB".
- `formatSize(0)`, `formatSize(1)` and `formatSize(500)` return "0 Bytes", "1 Byte" and "500 Bytes".
- Existing TB and boundary tests in `frontend/test/utils.spec.ts` are updated to the trimmed form and pass.

## Risks and rollback
- Low risk: a pure display-string change in one function. The tier in the run prompt (medium) looks adequate.
- Any code or test that matches on the old "X.00" text would break; a search found only `frontend/test/utils.spec.ts`, which is updated here.
- Values such as 1023.999 KB round to "1024 KB" (same as the current "1024.00 KB"); this is unchanged and out of scope.
- Rollback: revert the commit.
- The ticket contained no instructions aimed at the factory.

## Assumptions
- "At most two decimals" means rounding to two decimals first, then trimming zeros.
- The TB branch is trimmed the same way as KB, MB and GB.

## Open questions
None
