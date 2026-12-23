# Show the app version in the paste page footer

## Why

Bug reports lack the pastebin version because the paste page footer showed only a terse `v1.0.0`. The footer now says `Version: ` followed by the app version, which equals the version in package.json.

## What changed

The paste page footer text changed from `v<version>` to `Version: <version>` in `frontend/pages/PasteBin.tsx`. The footer test now expects the new text and checks that the old `v<version>` text is gone. A new worker test checks that `VERSION` equals the `version` in package.json, so the two cannot drift apart.

## How verified

`npm run test:factory && npm run check:factory` ran and exited 0. That covers the updated footer test and the new version consistency test. A review against the spec found every acceptance criterion met, and a security review found no issues. I did not check the page in a browser by hand.

## Risk and rollback

Low risk: one text change in a frontend component, plus tests. Roll back by reverting the commit.

## Out of scope

Any other page, the version and health endpoints, and the release process.
