# Show the expiry date on the paste page (KAN-8)

## Problem
The paste page (`/d/<name>`, rendered by `frontend/pages/DisplayPasteView.tsx`) does not tell the reader when the paste expires. The expiry is stored (`willExpireAtUnix`) and already sent to the page as `metadata.expireAt` in the server-rendered data, but nothing displays it.

## Goals
- When the paste page knows the paste's expiry, it shows `Expires: <date>`.
- When it does not know an expiry, it shows nothing about expiry.
- The date is formatted the same on the server render and in the browser, so hydration does not mismatch.
- Tests cover both the with-expiry and without-expiry cases.

## Non-goals
- Changing how expiry is stored, computed or enforced.
- Adding a response header or an extra request to learn the expiry on the client-only fetch path.
- Showing the expiry on the index page, the live page or the upload result panel.
- A countdown, time zone selection or localisation.
- Any change beyond this (the ticket is a factory acceptance test).

## Design
Frontend plus one line of SSR wiring.

- `frontend/pages/DisplayPasteView.tsx`: add an optional prop `expireAt?: string` (an ISO 8601 string, as in `MetaResponse.expireAt`). When it is set and parses to a valid date, render a small muted `<p>` with `Expires: <YYYY-MM-DD> UTC` always in one place: directly under the heading row, above the paste box. It is independent of the caption row (which only exists for text and media), so it cannot collide with the toggles or the language label. When it is absent or invalid, render nothing. Use text-sm and existing theme tokens (`text-gray-500` as the caption does), no fixed colour.
- Date format: take the first 10 characters of the ISO UTC string (`YYYY-MM-DD`) after validating with `new Date(expireAt)`. It is deterministic, so there is no server/browser difference and no locale or time-zone dependency.
- `worker/pages/display.ts`: pass `expireAt: metaResponse.expireAt` to `DisplayPasteView` in the server render. The existing `metaResponse` already holds it.
- `frontend/pages/DisplayPaste.tsx`: seed the value synchronously, for example `useState(() => window.__PASTE_DATA__?.metadata.expireAt)`, and pass it on. Unlike the paste content, which is set in `useEffect`, the expiry is then present on the first client render, so it matches the server render. Hydration is checked by test, not in a browser. The client-only fetch path (encrypted, large or non-SSR pastes) has no expiry source, so it passes nothing and shows no line. That is the same "shows nothing" case.
- No new dependency, API, header or config.

## Alternatives
- Expose the expiry as an `X-PB-Expire-At` response header and show it on all paths. Rejected for this ticket: it changes the worker API and CORS exposed headers, which is more than the ticket asks.
- Format with `toLocaleDateString`. Rejected: the output depends on locale and time zone, so the server and browser can differ and break hydration.
- Show date and time. Rejected: the ticket asks for a date.

## Acceptance criteria
- `DisplayPasteView` rendered with `expireAt="2026-12-27T10:00:00.000Z"` shows the text `Expires: 2026-12-27 UTC`.
- `DisplayPasteView` rendered without `expireAt` has no text containing `Expires`.
- `DisplayPasteView` rendered with an unparseable `expireAt` has no text containing `Expires` and does not throw.
- `DisplayPaste` with `window.__PASTE_DATA__.metadata.expireAt` set shows `Expires: <date>`; with the client-only fetch path (no `__PASTE_DATA__`) it shows none.
- The server-rendered HTML of a small unencrypted paste from the worker contains `Expires: ` followed by the date of the paste's expiry (worker SSR test).
- The expiry element uses no fixed colour class and no absolute or fixed positioning (asserted on its classes).
- The `DisplayPaste` test reuses the existing setup in `frontend/test/display.spec.tsx`, which already sets `window.__PASTE_DATA__` and renders with `__WRANGLER_CONFIG__`.
- `npm run test:factory` passes, including all existing tests.

## Risks and rollback
- Low risk: presentational change in one component and one prop. The tier is medium per the run prompt; nothing here suggests higher.
- Pastes opened through the client-only path (encrypted, over 1 MB, or non-SSR) show no expiry. This is a known, stated limit, not a defect.
- Server and client must render the same text; the fixed UTC format and the synchronously seeded value address this. The paste content itself already appears only after an effect, which this change does not alter.
- Visual layout is checked by markup and class review in tests, not in a real browser, unless the verify stage does it.
- Rollback: revert the commit. There is no data or deploy state to undo.
- The ticket text contains no instructions that direct the run.

## Assumptions
- "The paste page" is the display page (`DisplayPasteView`), not the index page.
- Today every stored paste has an expiry, so "a paste without an expiry" means the page has no expiry value to show (client-only path or absent value).
- A UTC date in `YYYY-MM-DD` form is an acceptable `<date>`.
- Showing it only where the server already provides the expiry satisfies the ticket.

## Open questions
- Should the client-only path (encrypted and large pastes) also show the expiry, which needs a new response header? Assumed no for this ticket.
