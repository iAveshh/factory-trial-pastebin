# End to end

The app did not start this round, so nothing was exercised against it. The criteria were checked by reading the diff only.

1. Footer shows `Version: 1.0.0`: not exercised. The diff sets the footer text to `Version: ${VERSION}`.
2. Old `v1.0.0` text is gone: not exercised. The diff removes the `v` prefix, and the updated test asserts it is absent.
3. Terms and Repository links remain: not exercised. The diff does not touch the links.
4. Drift test: not exercised. `worker/test/version.spec.ts` now compares `VERSION` with `package.json`.
5. `npm run test:factory` passes: not run in this stage.
