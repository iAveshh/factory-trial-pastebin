# Remember the uploader's IP address with each new paste

## Why
Support cannot trace an abuse report to the place a paste was uploaded from. Keeping the client address with the paste makes that possible.

## What changed
Planned: the worker reads the `CF-Connecting-IP` header when a paste is created and stores it as `uploaderIp` in the paste's KV metadata. It is absent when the header is missing. The value is kept across updates and the access-counter rewrite, and is never returned in any response body or header. New worker tests cover this.

## How verified
Not built yet. Planned: worker tests for the stored value, the missing header, the absence from every response, and preservation on update, run with `npm run test:factory`.

## Risk and rollback
Medium tier. The address is personal data stored raw for the life of the paste; retention and hashing are undecided and flagged for the product owner. Rollback is a revert; existing stored values expire with their pastes.

## Out of scope
Frontend changes, sign-in, deleting old addresses, an admin endpoint to read the address, hashing, and backfilling existing pastes.
