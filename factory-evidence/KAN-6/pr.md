# Show the paste size in KB above 1024 bytes

## Why

Large pastes show a long byte count that is hard to read. Sizes of 1024 bytes or more should read in KB with one decimal.

## What changed

Planned: `formatSize` prints KB with exactly one decimal, and the paste view shows "Size: <value>", so a 2048-byte paste reads "Size: 2.0 KB". Tests cover the formatter and the paste view.

## How verified

Not built yet. Plan: run the factory test command, covering the `formatSize` unit tests and a paste-view render test for 2048 bytes.

## Risk and rollback

Low. Cosmetic frontend change. Other `formatSize` call sites also show one decimal in the KB range. Roll back by reverting the commit.

## Out of scope

Byte, MB, GB and TB formatting, backend changes, and any other UI changes.
