# Show the service version in the footer

## Why
People reporting a problem cannot say which service version they used, since it is only available at `GET /version`.

## What changed
The index page footer (`frontend/pages/PasteBin.tsx`) now has a second centred paragraph below the links, showing `v` followed by the `VERSION` constant from `shared/constants.ts`. It uses small text (`text-sm`) with the inherited theme colour. It is a separate block, so the Terms & Conditions and Repository links do not move at 375 px. A new test in `frontend/test/index.spec.tsx` covers it.

## How verified
- `npm run test:factory` passed: 38 test files, 305 tests, including the new footer test. The test checks the text against the imported `VERSION`, that the element is separate from the links, that the link hrefs are unchanged, and that its classes have no absolute, fixed or sticky positioning and no fixed colour.
- `npm run check:factory` (eslint and tsc) passed.
- Code and security review found no open issues.
- Not verified: real rendering at 375 px and in the dark theme in a browser. Only markup and class checks in jsdom were done.

## Risk and rollback
Low risk: one presentational line in one component, with no API, config, dependency or data change. Revert the commit to roll back.

## Out of scope
Changing the version value, showing the version on other pages (live and display), and changes to `GET /version` or `/health`.
