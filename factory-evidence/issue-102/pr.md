# Add a POST /api/word-count endpoint (issue-102)

## Why

People who paste text cannot see its word count before saving, and the frontend has no cheap way to ask the server.

## What changed

A new `POST /api/word-count` route in the worker (`worker/index.ts`), handled by the new `handleWordCount` handler. It takes JSON `{ "text": "<string>" }` and answers `200` with `{ "words": n }`, where a word is a run of non-whitespace characters. It answers `400` for a body that is not JSON or has no string `text`, and `413` for a text longer than 10,000 UTF-16 code units. Tests are in `worker/test/wordCount.spec.ts`.

## How verified

`npm run test:factory && npm run check:factory` exited 0. A code review against the spec and a security review found no open findings. The factory formats the change's files. Not verified: behaviour under very large request bodies, which are read in full before the cap applies, as for other POST routes.

- AC1: worker/test/wordCount.spec.ts "counts words and answers JSON with no-store headers" - passed
- AC2: worker/test/wordCount.spec.ts "mixed whitespace is a single separator and edges are ignored" - passed
- AC3: worker/test/wordCount.spec.ts "empty and whitespace-only text count zero" - passed
- AC4: worker/test/wordCount.spec.ts "invalid JSON gives 400" - passed
- AC5: worker/test/wordCount.spec.ts "bodies without a string text give 400" - passed
- AC6: worker/test/wordCount.spec.ts "text over 10000 UTF-16 units gives 413" - passed
- AC7: worker/test/wordCount.spec.ts, the tests above cover 200, 400 and 413 and pass in `npm run test:factory` - passed
- AC8: worker/test/wordCount.spec.ts "other routes are unchanged" covers `/ping` and `/health`; the rest of the suite covers the others, and the route matches only POST `/api/word-count` - passed

## Risk and rollback

Medium tier: one new route and handler in `worker/**`, with no storage, auth or frontend change. A paste stored at the path `/api/word-count` would be shadowed by the route, which is accepted. Roll back by reverting the commit.

## Out of scope

Any change to the frontend, sign-in or storage; counting words in stored pastes; language-aware word segmentation.
