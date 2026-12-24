# feat: shorten a long paste name in the middle

## Why

Long paste names push other text out of a log line, and there is no shared helper that shortens them the same way everywhere.

## What changed

Planned: a new `shortenMiddle(text, max)` helper in `shared/shortenMiddle.ts` that cuts a long text in the middle with one `…`, with unit tests in `shared/test/`.

## How verified

Not built yet. Plan: unit tests for each acceptance criterion, run with `npm run test:factory`, and lint and type checks with `npm run check:factory`.

## Risk and rollback

Low: nothing uses the helper yet. Length is counted in UTF-16 code units, so a cut can split an emoji. Rollback is reverting the pull request.

## Out of scope

Using the helper in the worker or the frontend.
