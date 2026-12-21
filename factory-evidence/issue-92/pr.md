# Add a POST /api/text-length endpoint (issue-92)

## Why

People who paste text cannot see how long it is before saving, and the frontend has no cheap way to ask the server.

## What changed

Planned: a new worker route `POST /api/text-length` that takes `{ "text": "<string>" }` and answers `200` with `{ "length": <number> }`. A body that is not JSON, or has no string `text`, answers `400` with a message naming the field. A text longer than 10,000 answers `413`. New worker tests cover these cases.

## How verified

Not built yet. The plan is to add worker tests for the `200`, `400` and `413` cases and the 10,000 boundary, and to run them with `npm run test:factory`.

## Risk and rollback

Low. The endpoint is stateless and reads and writes no storage. Revert the change to roll back.

## Out of scope

Any change to the frontend, sign-in or storage.
