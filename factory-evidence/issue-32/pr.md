# Say "Invalid manage URL" for a URL that does not parse

## Why
The error for unparseable text in the manage-URL field read "Invalid URL", which did not say which field is wrong.

## What changed
In `verifyManageUrl` (`frontend/utils/utils.ts`) the message for unparseable input is now "Invalid manage URL". A unit test in `frontend/test/utils.spec.ts` covers it. No logic, API or dependency change.

## How verified
`npm run test:factory` passed (35 files, 291 tests), including the new test for `"not a url"`. `npm run typecheck` passed. The existing tests for the foreign origin, missing colon and valid URL cases still pass. No manual check of the settings panel was done.

## Risk and rollback
Display string only. A repository search found no code that matches on the old text. Revert the commit to roll back.

## Out of scope
Changing which URLs are valid, and the other error messages.
