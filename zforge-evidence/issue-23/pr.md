# Trim trailing zeros in formatted sizes

## Why
formatSize always printed two decimals for KB, MB, GB and TB, so sizes read "1.50 KB" or "2.00 MB". The trailing zeros added noise in the upload error message and in file lists and labels.

## What changed
- In `frontend/utils/utils.ts`, the KB, MB, GB and TB branches of `formatSize` now convert the `toFixed(2)` result with `Number()`. Sizes show at most two decimals with trailing zeros removed, such as "1.5 KB", "2 MB" and "1.25 GB". Rounding, thresholds and the byte outputs are unchanged.
- In `frontend/test/utils.spec.ts`, the existing assertions are updated to the trimmed form, and cases are added for 1536, 2 MiB, 1.25 GiB, 1100 and 500 bytes.
- No caller of `formatSize` was edited.

## How verified
- `npm run test:factory && npm run typecheck` exited 0.
- The unit tests cover every acceptance criterion in the spec.
- Code review and security review found no issues (review.md, security.md). The pre-done checkpoint is APPROVE.
- Not verified: manual checks in the browser UI.

## Risk and rollback
Low risk: a display-string change in one function. Any code that matches on the old "X.00" text would break. A search found only the test file, which is updated. Rollback: revert the commit.

## Out of scope
Changing units or byte thresholds, changing callers, and locale-aware formatting.
