# feat: add a POST /api/word-count endpoint

## Why

People who write scripts against the pastebin want to know how many words a text has before they send it.

## What changed

The worker now answers POST /api/word-count with {"words": n} for the raw request body. Words are separated by spaces, tabs, carriage returns and newlines. The body is counted as a stream, and more than 1048576 bytes is refused with 413. The new code stores and logs nothing.

## How verified

After the base branch was merged in, the test command and the build command (lint and type check) were run again and succeeded: 41 test files and 349 tests passed, including the 11 tests in worker/test/wordCount.spec.ts. The diff was also reviewed for code quality and security, with no blocking finding. In this verification no request was sent to a deployed worker, and CPU time for a 1 MiB body on the platform was not measured.

- AC1: worker/test/wordCount.spec.ts, "counts words and answers no-store JSON with CORS" - passed
- AC2: worker/test/wordCount.spec.ts, "ignores leading, repeated and trailing separators" - passed
- AC3: worker/test/wordCount.spec.ts, "answers 0 for no body, an empty body and only separators" - passed
- AC4: worker/test/wordCount.spec.ts, "separates on tab and carriage return, not on a non-breaking space" and "counts a word split across chunks once" - passed
- AC5: worker/test/wordCount.spec.ts, "accepts exactly 1048576 bytes", "refuses 1048577 bytes" and "refuses a streamed body with no declared length" - passed
- AC6: worker/test/wordCount.spec.ts, "GET /api/word-count answers 404 and no word count" - passed
- AC7: npm run test:factory, the full suite including the tests above - passed

## Risk and rollback

The endpoint needs no sign-in, also where uploads are protected, and has no rate limit. It reads at most about 1 MiB per request. Roll back by reverting the two feature commits; no data is involved.

## Out of scope

The frontend, sign-in, documentation pages and stored data.

## Project template

### What changed

A new POST /api/word-count endpoint on the worker returns the number of words in the request body.

### How to test

Run npm run test:factory.

- [x] The tests cover the change
