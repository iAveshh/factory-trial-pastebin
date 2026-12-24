# feat: add a countLines helper

## Why

Log lines and list views want to state how many lines a text paste has, and there was no shared helper that counts them the same way everywhere.

## What changed

A new pure helper countLines in shared/countLines.ts, with five unit tests in shared/test/countLines.spec.ts. The empty string has no lines, one newline at the end does not start a new line, and a CRLF pair counts as one break. A lone carriage return is not a line break. Nothing imports the helper yet.

## How verified

The workflow ran the test command (npm run test:factory, 351 tests passed) and the check command (npm run check:factory, lint and type check), both with exit 0. The code review and the security review found nothing to fix. No manual check in the running app, because nothing uses the helper yet.

- AC1: shared/test/countLines.spec.ts, "the empty string has no lines" - passed
- AC2: shared/test/countLines.spec.ts, "one newline at the end does not start a new line" - passed
- AC3: shared/test/countLines.spec.ts, "each newline between text separates lines, including empty ones" - passed
- AC4: shared/test/countLines.spec.ts, "CRLF counts as one line break" - passed
- AC5: the tests named for AC1 to AC4 in shared/test/countLines.spec.ts assert each statement - passed

## Risk and rollback

Low: a new module that nothing imports, so runtime behaviour does not change. Revert the pull request to roll back. The helper counts differently from the line numbers of the code viewer for text ending in a newline, which matters only if the frontend adopts it later.

## Out of scope

Using the helper in the worker or the frontend, and changing the line numbers of the code viewer or editor.

## Project template

### What changed

A shared countLines helper that counts the lines of a text paste, with unit tests.

### How to test

Run npm run test:factory.

- [x] The tests cover the change
