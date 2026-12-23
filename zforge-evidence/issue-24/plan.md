# Plan: Fix the grammar of the manage-URL error messages

## Overview
Two string literals in `verifyManageUrl` change. Tests are written and run first, then the fix, and both land in one commit so the tree is never red. Allowed commands: `npm run test:factory`, `npm run typecheck`, `npx --yes pnpm@10 install --frozen-lockfile`. No other project command is used; code is written to the prettier settings in `package.json` (no semicolons, double quotes, 2 spaces, 120 columns, trailing commas) so CI formatting passes.

## Task 1: Failing tests for verifyManageUrl messages
Covers: all acceptance criteria.

Files: `frontend/test/utils.spec.ts` (modify). The existing file already imports from `"../utils/utils.js"`.

1. Change the import to `import { formatSize, verifyManageUrl } from "../utils/utils.js"`.
2. Append a `describe("verifyManageUrl", ...)` block with `const config = { DEPLOY_URL: "https://pb.example.com" } as Env` (`Env` is the global worker type used by `verifyManageUrl`'s signature) and three tests:
   - foreign origin: `verifyManageUrl("https://evil.example.org/abc:secret", config)` equals `[false, "URL should start with https://pb.example.com"]`.
   - no colon: `verifyManageUrl("https://pb.example.com/abc", config)` equals `[false, "URL should contain a colon after the paste name"]`.
   - valid: `verifyManageUrl("https://pb.example.com/abc:secret", config)` equals `[true, ""]`.
3. Run `npm run test:factory`. Expected: the two message tests fail on the old text, the valid-case test passes. Do not commit yet.

## Task 2: Fix the two messages and commit
Covers: criteria 1 to 3.

Files: `frontend/utils/utils.ts` (modify).

1. Line 48: `URL should starts with ${config.DEPLOY_URL}` becomes `URL should start with ${config.DEPLOY_URL}`.
2. Line 50: `URL should contain a colon` becomes `URL should contain a colon after the paste name`.
3. Run `npm run test:factory`. Expected: all tests pass.
4. Run `npm run typecheck`. Expected: no errors (fix the `Env` cast if it complains).
5. Commit Tasks 1 and 2 together: `fix: correct grammar of manage-URL error messages`.

## Acceptance mapping
- Foreign origin message: Task 1 test 1, Task 2 step 1.
- Missing colon message: Task 1 test 2, Task 2 step 2.
- Valid URL unchanged: Task 1 test 3.
- `npm run test:factory` and `npm run typecheck`: Task 2 steps 3 and 4.
