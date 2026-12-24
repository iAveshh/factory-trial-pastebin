# Fix the grammar of the manage-URL error messages

## Why
The manage-URL validation messages were ungrammatical ("should starts with") and the colon message did not say where the colon belongs.

## What changed
In `verifyManageUrl` (`frontend/utils/utils.ts`) the messages are now "URL should start with <DEPLOY_URL>" and "URL should contain a colon after the paste name". Three unit tests in `frontend/test/utils.spec.ts` cover both messages and the valid case.

## How verified
`npm run test:factory` and `npm run typecheck` both passed (exit code 0). Code review and security review found no issues. The paste settings panel was not checked manually.

## Risk and rollback
Low risk, string literals only. An external consumer matching the old text would break; none was found in the repository. Roll back by reverting the commit.

## Out of scope
Changing what counts as a valid manage URL, the return shape, or the callers.
