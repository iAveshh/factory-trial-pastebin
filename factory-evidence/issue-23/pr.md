# Trim trailing zeros in formatted sizes

## Why
`formatSize` always prints two decimals, so sizes read "1.50 KB" or "2.00 MB". The trailing zeros add noise in the upload error message and the file list.

## What changed
Planned: `formatSize` in `frontend/utils/utils.ts` will round to two decimals and drop trailing zeros ("1.5 KB", "2 MB", "1.25 GB"). Byte outputs and thresholds stay the same. The tests in `frontend/test/utils.spec.ts` will be updated and extended.

## How verified
Not built yet. The plan is to run the factory tests and the typecheck after updating the unit tests for the new output.

## Risk and rollback
Low risk: a display-string change in one function. Roll back by reverting the commit.

## Out of scope
Changing units or the byte thresholds.
