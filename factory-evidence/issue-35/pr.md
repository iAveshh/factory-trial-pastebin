# Refuse expirations shorter than 60 seconds (issue-35)

## Why

Cloudflare KV refuses a time-to-live under 60 seconds, so uploads with such an expiration fail later or behave unpredictably. Users should be told what is wrong at upload time.

## What changed

Planned: the write handler will refuse a parsed expiration under 60 seconds with status 400 and the message `expiration must be at least 60 seconds`. Tests will cover the refused, accepted, default and clipped cases.

## How verified

Not built yet. The plan is to add tests in `worker/test/uploadOptions.spec.ts` and run the factory test command and typecheck.

## Risk and rollback

Low. Clients sending sub-60-second expirations now get a 400. Roll back by reverting the commit.

## Out of scope

Changing the default or maximum expiration, and the multipart-upload handler.
