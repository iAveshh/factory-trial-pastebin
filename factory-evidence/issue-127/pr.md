# feat: add a POST /api/word-count endpoint

## Why

People who write scripts against the pastebin want to know how many words a text has before they send it.

## What changed

Planned: the worker answers `POST /api/word-count` with `{"words": n}`. Words are separated by spaces, tabs, carriage returns and newlines. Bodies over 1 MiB get `413`. Nothing is stored or logged by the new code.

## How verified

Not built yet. Plan: worker tests for counting, separators, the empty body, the size limit on both sides and `GET` on the path, run with `npm run test:factory`, plus `npm run check:factory`.

## Risk and rollback

The endpoint needs no sign-in and reads at most about 1 MiB per request. Roll back by reverting the commit; no data is involved.

## Out of scope

The frontend, sign-in, documentation pages and stored data.
