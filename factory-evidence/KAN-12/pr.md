# Show the app version in the paste page footer

## Why

Bug reports lack the pastebin version because the paste page footer shows only a terse `v1.0.0`. The footer should say `Version: ` followed by the app version from package.json.

## What changed

Planned: the paste page footer text changes from `v<version>` to `Version: <version>`. The existing footer test is updated, and a new test checks that the shown version equals the version in package.json.

## How verified

Not built yet. The plan is to run the frontend footer test and the version consistency test with `npm run test:factory`.

## Risk and rollback

Low risk: one text change in a frontend component. Roll back by reverting the commit.

## Out of scope

Any other page, the version and health endpoints, and the release process.
