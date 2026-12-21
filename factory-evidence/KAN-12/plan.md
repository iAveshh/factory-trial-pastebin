# Plan: Show the app version in the paste page footer (KAN-12)

Tier: medium. Commands used: `npm run test:factory` only. No formatting step (the factory formats).

Approach: keep `VERSION` in `shared/constants.ts` as the single value. Change the footer text and add a drift test against `package.json`. No build or config change.

## Task 1: Drift test (VERSION equals package.json version)

Files: `worker/test/version.spec.ts`

1. Write the test first. Add `import { readFileSync } from "node:fs"` and this test after "VERSION is a plain semver string":
   ```ts
   test("VERSION equals the version in package.json", () => {
     const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { version: string }
     expect(VERSION).toStrictEqual(pkg.version)
   })
   ```
   The path is relative to the project root, the vitest cwd. If the worker pool cannot read it with `node:fs`, fall back to `import pkg from "../../package.json"` (the JSON import works in vite) and assert the same thing.
2. Run `npm run test:factory`. Expected: passes, since both are 1.0.0. This is a guard test, so it is green on arrival. Temporarily changing `VERSION` would make it fail; the build step must confirm this once (set `VERSION` to "9.9.9", run the tests, see this test fail, revert). The test runs in the worker vitest project.
3. Commit: `test: VERSION must match package.json version (KAN-12)`

## Task 2: Footer text "Version: x" (covers the footer criteria)

Files: `frontend/test/index.spec.tsx`, `frontend/pages/PasteBin.tsx`

1. Failing test first. In the test "shows the service version in the footer" (line ~282), change `getByText(`v${VERSION}`)` to `getByText(`Version: ${VERSION}`)`. Add `expect(within(footer).queryByText(`v${VERSION}`)).toBeNull()`. Keep the existing link, class and parent assertions.
2. Run `npm run test:factory`. Expected: that test fails, because the footer still shows `v1.0.0`.
3. Implement. In `frontend/pages/PasteBin.tsx` line 288, change `` {`v${VERSION}`} `` to `` {`Version: ${VERSION}`} `` in the same `<p className="text-sm">`.
4. Search for other tests that match the old text: grep `v1\.0|v\$\{VERSION\}` under `frontend/` and `worker/test`. Re-run the grep rather than trust planning notes; planning found only `index.spec.tsx:285` and the `version.spec.ts` check of the `v1.0.0` bad-input case, which is unrelated. Update any other match.
5. Run `npm run test:factory`. Expected: all pass.
6. Commit: `feat: show "Version: x" in the paste page footer (KAN-12)`

## Criteria map

- Footer contains `Version: 1.0.0`: task 2.
- Old `v1.0.0` not shown: task 2 (the `queryByText` null assertion).
- Terms and Repository links remain: task 2 (existing assertions kept).
- Test fails on drift: task 1.
- `npm run test:factory` passes: the final step of both tasks.

## Risks

- A `node:fs` read may be unavailable in the worker pool. Task 1 gives the JSON-import fallback.
- No other source changes. Rollback is a revert.
