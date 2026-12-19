# Show the service version in the footer (issue-66)

## Why
People reporting a problem cannot say which service version they used, since it is only available at `GET /version`.

## What changed
Planned: the index page footer gets a second line, `v` followed by the `VERSION` constant from `shared/constants.ts`. It uses theme colours, is a separate centred block so the links do not move at 375 px, and has a frontend test.

## How verified
Not built yet. The plan is a frontend test in `frontend/test/index.spec.tsx` that checks the footer text against `VERSION`, plus the full `npm run test:factory` run.

## Risk and rollback
Low risk: a single presentational line in one component. Revert the commit to roll back.

## Out of scope
Changing the version, showing it on other pages, and changes to `GET /version`.
