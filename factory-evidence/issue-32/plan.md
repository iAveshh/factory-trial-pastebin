# Plan: Say "Invalid manage URL" for a URL that does not parse

Tier: medium. Test command: `npm run test:factory`. Typecheck: `npm run typecheck`.

## Task 1: Failing test for the unparseable case

Files: `frontend/test/utils.spec.ts` (inside the existing `verifyManageUrl` describe block, which already defines `config`).

1. Add a test `it("rejects text that is not a URL", ...)` asserting `verifyManageUrl("not a url", config)` equals `[false, "Invalid manage URL"]`.
2. Run `npm run test:factory`. Expected: the new test fails (received "Invalid URL"); the existing three tests (foreign origin, missing colon, valid URL) pass and cover the other acceptance criteria.
3. Do not commit yet, because the tree must stay green per commit; commit together with Task 2.

## Task 2: Change the message

Files: `frontend/utils/utils.ts`, line 58.

1. Change `return [false, "Invalid URL"]` to `return [false, "Invalid manage URL"]` in the `TypeError` branch of `verifyManageUrl`. Nothing else changes.
2. Run `npm run test:factory`. Expected: all tests pass.
3. Run `npm run typecheck`. Expected: no errors.
4. Format with `pnpm fmt` if allowed in the build stage, otherwise match the existing style (no semicolons, double quotes).
5. Commit: `fix: say "Invalid manage URL" for an unparseable manage URL`.

## Acceptance criteria mapping

- Unparseable input returns `[false, "Invalid manage URL"]`: Task 1 and Task 2.
- Foreign origin, missing colon and valid URL results unchanged: existing tests, rerun in Task 2.

The repository search found no other use of the old text. `PasteSettingPanel.tsx` only displays the message and `PasteBin.tsx` only reads the boolean.
