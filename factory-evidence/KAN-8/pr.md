# Show the expiry date on the paste page

## Why
Readers of a paste cannot see when it will expire, although the server already knows and sends the date to the page.

## What changed
Planned: an optional `expireAt` prop on `DisplayPasteView` renders `Expires: <YYYY-MM-DD> UTC` when set and nothing when absent. The worker's server render and the hydrated client pass the expiry from the existing paste metadata. Tests cover the view, the hydrated page and the server-rendered HTML.

## How verified
Not built yet. Plan: frontend tests for the with-expiry, without-expiry and invalid-value cases, a worker SSR test for the rendered HTML, and a full `npm run test:factory` run.

## Risk and rollback
Low risk: one presentational line and one prop. Pastes loaded only through the client fetch path (encrypted or large) show no expiry. Roll back by reverting the commit; there is no data to undo.

## Out of scope
Changing how expiry is stored or enforced, a new response header for the client-only path, other pages, and any localisation or countdown.
