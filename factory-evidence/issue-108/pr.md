# Mask the password in a database URL for log lines

## Why

Log lines that mention the test database must not show its password, and there is no helper to hide it.

## What changed

Planned: a new helper `shared/maskDbUrl.ts` exporting `maskDbUrl(url)`, which replaces the URL password with `***`, returns a password-free URL unchanged and returns `<invalid url>` for non-URLs. New tests in `shared/test/maskDbUrl.spec.ts`. It uses only Node built-ins.

## How verified

Not built yet. The plan is to run the new tests in the `Shared` vitest project and the factory checks.

## Risk and rollback

Low: one new pure function with no callers. Roll back by deleting the two new files.

## Out of scope

Anything in `worker/` or `frontend/`, wiring the helper into existing log calls, and masking secrets other than the URL password.
