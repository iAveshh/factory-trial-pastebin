# Never cache a failed sign-in (issue-58)

## Why
A failed basic-auth sign-in answers 401 without a cache header, so a proxy may store it.

## What changed
Planned: in `worker/pages/auth.ts`, both 401 answers (missing and wrong password) get `Cache-Control: no-store`. The wrong-password case returns the same status and body as before instead of throwing. Tests cover both cases.

## How verified
Not built yet. Plan: new unit tests for the missing and wrong-password cases, plus the existing test suite and format check.

## Risk and rollback
Small, in an authentication path. Status, body and `WWW-Authenticate` are unchanged. Revert the commit to roll back.

## Out of scope
How passwords are checked, and every other route.
