# Return the expiry time on paste reads (issue-38)

## Why

A client reading a paste cannot learn when it expires without a second call to the metadata endpoint.

## What changed

Planned: `GET /<name>` and `HEAD /<name>` of an existing paste return an `X-Paste-Expires` header (ISO 8601 UTC, same as `expireAt` in the metadata endpoint), and the header is added to `Access-Control-Expose-Headers`. The API doc gets a line about it. Tests cover GET, HEAD, missing paste and the expose list.

## How verified

Not built yet. The plan is to add worker tests for each acceptance criterion and run the factory test suite and the typecheck.

## Risk and rollback

Low: one additive response header, no storage change. Roll back by reverting the commit.

## Out of scope

Changing how expiry is stored or computed; other roles such as `/m/`, `/a/`, `/d/`, `/h/`; the 304 response.
