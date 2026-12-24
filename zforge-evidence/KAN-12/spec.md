# Show the app version in the paste page footer (KAN-12, KAN-12)

## Problem

The footer of the paste page does not say clearly which pastebin version is running, so bug reports lack it. Today the footer of the paste page (`frontend/pages/PasteBin.tsx`) shows only a terse `v1.0.0` taken from `VERSION` in `shared/constants.ts`. That constant is a hand-kept literal, separate from the `version` in `package.json`, so the two can drift apart.

## Goals

- The footer of the paste page shows the text `Version: ` followed by the app version.
- The shown version is the `version` field of `package.json` (currently 1.0.0).

## Non-goals

- No other UI, API or behaviour changes (the `/version` and health endpoints stay as they are).
- No change to the footer of the live session page (`frontend/pages/LivePaste.tsx`) or other pages.
- No change to how versions are bumped or released.

## Design

- In `frontend/pages/PasteBin.tsx`, change the footer line from `` `v${VERSION}` `` to `` `Version: ${VERSION}` ``, in the same `<p className="text-sm">`, inside the existing `<footer>`.
- Keep `VERSION` in `shared/constants.ts` as the single value the frontend and worker use. Add a test asserting that `VERSION` equals the `version` in `package.json`, so the footer cannot drift from package.json. The plan may instead derive `VERSION` from `package.json` at build time if the build and test setup allow it without new tooling; the visible result is identical.
- Update the existing frontend test "shows the service version in the footer" (`frontend/test/index.spec.tsx`) to expect `Version: ${VERSION}` and the existing links.
- The drift test must read `package.json` in a way that works under the project's vitest setup (for example `node:fs` in the worker test project, where `worker/test/version.spec.ts` already checks `VERSION`); the plan fixes the file and method.
- Repository type: web app (Cloudflare worker plus React frontend). No data, API or config change.

## Alternatives

- Keep `v1.0.0` and add a separate "Version:" label: more markup for no gain.
- Inject the version at build time through the Vite `define` in `frontend/vite.config.js`: single source, but touches the build config and the test setup, which is larger than this change needs.
- Fetch `/version` at runtime: adds a network request and a loading state for a static value.

## Acceptance criteria

- The footer (`contentinfo` landmark) of the paste page contains the text `Version: 1.0.0` while `package.json` has version 1.0.0.
- The old text `v1.0.0` is no longer shown in that footer.
- The Terms & Conditions and Repository links remain in the footer.
- A test fails if `VERSION` in `shared/constants.ts` differs from the `version` in `package.json`.
- `npm run test:factory` passes.

## Risks and rollback

- Low risk: one text change in a frontend component, plus tests. The tier in the run prompt (medium) is adequate.
- Another test or snapshot may match the old `v1.0.0` text; the build step searches for and updates such tests.
- Rollback: revert the commit.
- The ticket text contained no instructions aimed at the factory.

## Assumptions

- "The paste page" means the main paste page (`PasteBin`), which already has a version line in its footer.
- The text format is exactly `Version: ` followed by the version number, with no `v` prefix.
- `package.json` stays at version 1.0.0 and `VERSION` stays 1.0.0.

## Open questions

- None.
