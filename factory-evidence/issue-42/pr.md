# Record the uploader's IP address with each paste (issue-42, #42)

## Why

When a paste is reported for abuse there is no way to tell who uploaded it. Recording the uploader's IP address lets operators trace abuse.

## What changed

Planned: add an optional `uploaderIp` field to the paste metadata. `POST` stores the value of the `CF-Connecting-IP` header (length-bounded); `PUT` keeps the original value; a missing header is allowed. The metadata migration copies the field so the access-counter rewrite does not lose it. The IP is not returned by the API.

## How verified

Not built yet. Plan: tests for POST with and without the header, PUT keeping the original IP, the access-counter rewrite keeping the IP, and the API response not containing it; then `npm run test:factory` and `npm run typecheck`.

## Risk and rollback

An IP address is personal data, so deployers may need to update their privacy notice. Revert the commit to roll back; stored extra fields are ignored by older code.

## Out of scope

An abuse-report form or admin page, backfilling existing pastes, and exposing the IP to clients.
