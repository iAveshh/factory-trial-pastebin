# Add a POST /api/word-count endpoint (issue-102)

## Why

People who paste text cannot see its word count before saving, and the frontend has no cheap way to ask the server.

## What changed

Planned: a new `POST /api/word-count` route in the worker, handled by a new `handleWordCount` handler. It answers `200` with `{ "words": n }`, `400` for a body that is not JSON or has no string `text`, and `413` for a text longer than 10,000 characters. New tests cover these cases.

## How verified

Not built yet. The plan is to add worker tests for the 200, 400 and 413 cases and run `npm run test:factory`.

## Risk and rollback

Medium tier: one new route and handler in `worker/**`, with no storage, auth or frontend change. Roll back by reverting the commit.

## Out of scope

Any change to the frontend, sign-in or storage.
