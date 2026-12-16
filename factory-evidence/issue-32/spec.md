# Say "Invalid manage URL" for a URL that does not parse

## Problem
`verifyManageUrl` in `frontend/utils/utils.ts` returns "Invalid URL" when the text is not a URL at all. Users see this as the manage-URL field error in the paste settings panel, and it does not say which field is wrong.

## Goals
- The message for unparseable input reads "Invalid manage URL".

## Non-goals
- Changing which URLs are valid.
- Changing the other error messages or the valid result.

## Design
Repository type: web app (frontend library code). Change one string literal in the `TypeError` branch of `verifyManageUrl` (`frontend/utils/utils.ts`, about line 58) from "Invalid URL" to "Invalid manage URL". No logic, API or dependency change. Add a unit test in `frontend/test/utils.spec.ts`, in the existing `verifyManageUrl` describe block, for the unparseable case.

## Alternatives
- Leave the message as is: rejected, since it does not name the field.
- Pass the field name in as a parameter: rejected as over-engineered for one message.

## Acceptance criteria
- `verifyManageUrl("not a url", config)` returns `[false, "Invalid manage URL"]`.
- Foreign origin still returns `[false, "URL should start with <DEPLOY_URL>"]`.
- A URL with no colon in the path still returns `[false, "URL should contain a colon after the paste name"]`.
- A valid URL still returns `[true, ""]`.

## Risks and rollback
Very low risk: a display string only. Anything matching on the old text would break; the repository search found no such use besides the panel, which just displays it. Roll back by reverting the commit.

## Assumptions
- Tier medium as given; no risk above it.

## Open questions
None
