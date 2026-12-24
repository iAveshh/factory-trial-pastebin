# Count the lines of a paste

## Why

Log lines and list views want to state how many lines a text paste has, and there is no shared helper that counts them the same way everywhere.

## What changed

Planned: a new helper `countLines` in `shared/countLines.ts` with unit tests in `shared/test/`. The empty string has no lines, one newline at the end does not start a new line, and a CRLF pair counts as one break.

## How verified

Not built yet. The plan is to write unit tests for each acceptance criterion first, then run the test suite and the lint and type check.

## Risk and rollback

Low: a new module that nothing imports yet. Revert the pull request to roll back.

## Out of scope

Using the helper in the worker or the frontend, and changing the line numbers of the code viewer or editor.
