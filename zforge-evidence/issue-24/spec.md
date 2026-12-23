# Fix the grammar of the manage-URL error messages

## Problem
`verifyManageUrl` in `frontend/utils/utils.ts` returns "URL should starts with <DEPLOY_URL>", which is ungrammatical, and "URL should contain a colon", which does not say where the colon belongs. Users see these in the paste settings panel as the manage-URL field error.

## Goals
- The foreign-origin message reads "URL should start with <DEPLOY_URL>".
- The missing-colon message reads "URL should contain a colon after the paste name".

## Non-goals
- Changing what counts as a valid manage URL.
- Changing the return shape `[boolean, string]` or the callers in `PasteSettingPanel.tsx` and `PasteBin.tsx`.

## Design
Repository type: web app (frontend library code). Edit the two string literals in `verifyManageUrl` (`frontend/utils/utils.ts`, around lines 48 and 50). No logic, API or dependency change. Add or extend unit tests for `verifyManageUrl` covering both error messages and the valid case, next to the existing utils tests.

## Alternatives
- Leave the messages as they are: rejected, the ticket asks for the fix and it is trivial.
- Move messages into a shared constants or i18n module: rejected as out of scope for a two-string fix.

## Acceptance criteria
- `verifyManageUrl` with a foreign origin returns `[false, "URL should start with <DEPLOY_URL>"]`, with the configured DEPLOY_URL substituted.
- `verifyManageUrl` with no colon in the path returns `[false, "URL should contain a colon after the paste name"]`.
- Valid manage URLs still return `[true, ""]`.
- `npm run test:factory` and `npm run typecheck` pass.

## Risks and rollback
Low risk: string literals only. Tier medium per the run prompt; nothing here suggests higher. A search found no other code matching the old text, but any external test or consumer matching the old strings would break. Rollback: revert the commit.

## Assumptions
- No Jira key is configured in `factory.yaml`, so the title carries no Jira id.
- No other code depends on the old message text.

## Open questions
None
