# Say "Invalid manage URL" for a URL that does not parse

## Why
The error for unparseable text in the manage-URL field reads "Invalid URL", which does not say which field is wrong.

## What changed
Planned: in `verifyManageUrl` (`frontend/utils/utils.ts`) the message for unparseable input becomes "Invalid manage URL", with a unit test in `frontend/test/utils.spec.ts`.

## How verified
Not built yet. The plan is to add the unit test first, then run `npm run test:factory` and `npm run typecheck`.

## Risk and rollback
Display string only. Revert the commit to roll back.

## Out of scope
Changing which URLs are valid, and the other error messages.
