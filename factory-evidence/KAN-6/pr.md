# Show the paste size in KB above 1024 bytes

## Why

Large pastes show a long byte count that is hard to read. Sizes of 1024 bytes or more should read in KB with one decimal.

## What changed

`formatSize` now prints KB with exactly one decimal (2048 bytes gives "2.0 KB"). Sizes whose KB value would round to 1024.0 now show as MB instead (1048575 bytes gives "1 MB"). Byte, GB and TB output is unchanged. The paste view shows a "Size: <value>" line for text, placeholder and raw media pastes, so a 2048-byte paste reads "Size: 2.0 KB". Other `formatSize` call sites also show one decimal in the KB range. Unit tests cover the formatter and render tests cover the paste view.

## How verified

The factory test and check command (`npm run test:factory && npm run check:factory`) exited 0 on the build (319 tests passed, eslint and tsc clean). The last commit, the MB rollover fix, came after that run, so the workflow reruns the tests after this run. New and updated tests: `formatSize` for 1023, 1024, 1536, 2048, 1100, the 1 MiB boundary (1048524 and 1048575) and MB and above; paste-view render tests for a 2048-byte text paste ("Size: 2.0 KB"), a placeholder paste and a raw media paste. A review against the spec and a security review found no blocking issues, and the pre-done checkpoint was approved. Not verified: the file paste kind has no dedicated render test, and no manual check in a browser was done.

## Risk and rollback

Low. Cosmetic frontend change with no backend, data or dependency impact. Roll back by reverting the commit.

## Out of scope

Byte, GB and TB formatting, backend changes, and any other UI changes.
