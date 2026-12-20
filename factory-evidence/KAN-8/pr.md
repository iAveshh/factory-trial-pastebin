# Show the expiry date on the paste page

## Why
Readers of a paste cannot see when it will expire, although the server already knows and sends the date to the page.

## What changed
`DisplayPasteView` takes an optional `expireAt` prop and renders a muted `Expires: <YYYY-MM-DD> UTC` line under the heading row. It renders nothing when the value is absent or invalid. The date is the first 10 characters of the UTC ISO string, so the server and browser output match. The worker's server render passes `metaResponse.expireAt`. `DisplayPaste` seeds the value from `window.__PASTE_DATA__` in its initial state, so the first client render matches the server render. Tests cover the view, the hydrated page, the first-render case and the server-rendered HTML.

## How verified
- `npm run test:factory && npm run check:factory` exited 0. This includes the new tests and all existing ones.
- The new tests cover these cases:
  - view with a valid expiry
  - view with no expiry
  - view with an invalid expiry
  - class assertions (no fixed colour, no absolute or fixed positioning)
  - `DisplayPaste` with `__PASTE_DATA__`
  - `DisplayPaste` on the client-only path (no line)
  - a `renderToString` first-render check
  - the worker SSR HTML
- A code review and a security review found nothing open. A reviewer checkpoint answered APPROVE.
- Not verified: hydration and layout in a real browser. Both are checked by tests and markup only.

## Risk and rollback
Low risk: one presentational line and one prop. Pastes loaded only through the client fetch path (encrypted or large) show no expiry. Roll back by reverting the commit; there is no data to undo.

## Out of scope
Changing how expiry is stored or enforced, a new response header for the client-only path, other pages, and any localisation or countdown.
