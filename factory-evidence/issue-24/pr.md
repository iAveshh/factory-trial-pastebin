# Fix the grammar of the manage-URL error messages

## Why
The manage-URL validation messages are ungrammatical ("should starts with") and the colon message does not say where the colon belongs.

## What changed
Planned: change the two error strings in `verifyManageUrl` to "URL should start with <DEPLOY_URL>" and "URL should contain a colon after the paste name", and add tests for both messages and the valid case.

## How verified
Not built yet. Plan: unit tests for `verifyManageUrl`, plus `npm run test:factory` and `npm run typecheck`.

## Risk and rollback
Low risk, string literals only. Roll back by reverting the commit.

## Out of scope
Changing what counts as a valid manage URL.
