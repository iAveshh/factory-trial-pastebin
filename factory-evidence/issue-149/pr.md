# feat: add a helper that shortens long strings for log lines

## Why

Log lines of the worker print long strings in full, which makes them hard to read.

## What changed

Planned: a new helper `truncateForLog(text, max)` in `shared/truncate.ts`, with tests in `shared/test/truncate.spec.ts`. It returns the text unchanged when its length is at most `max`, else its first `max` characters followed by `...`. Nothing calls it yet.

## How verified

Not built yet. Plan: tests for AC1 to AC3 in the new spec file, run with `npm run test:factory`, and lint and type check with `npm run check:factory`.

## Risk and rollback

No runtime behaviour changes, as nothing calls the helper. Rollback is reverting the pull request.

## Out of scope

The worker, the frontend, documentation pages and any existing file.
