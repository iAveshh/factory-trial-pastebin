# Show the service version in the footer (issue-66, #66)

## Problem
A person who reports a problem cannot say which version of the service they used, because the version is only exposed through `GET /version`. The index page (`frontend/pages/PasteBin.tsx`) footer shows only the Terms & Conditions and Repository links.

## Goals
- The index page footer shows `v` followed by the `VERSION` constant from `shared/constants.ts`, for example `v1.0.0`.
- The text is readable in the light and dark themes.
- The text does not shift the other footer content on a 375 px wide screen.
- A frontend test covers the display.

## Non-goals
- Changing the version value.
- Showing the version on other pages, including the live page (`LivePaste.tsx`) and the display page.
- Changing `GET /version` or `/health`.

## Design
Frontend only. In `frontend/pages/PasteBin.tsx`, add `VERSION` to the existing import from `../../shared/constants.js` (line 15) and add a second `<p>` inside the existing `<footer>`, after the links paragraph, rendering `v{VERSION}`.

- Style with the existing theme tokens and small muted text (`text-sm`, inheriting the page's foreground colour; no `muted-foreground` token exists in the frontend, so do not use it, and use no fixed colour class) so contrast holds in both themes. The implementer must check which tokens exist.
- It is a separate block-level paragraph, centred like the footer. The links paragraph is unchanged, so it cannot move on a narrow screen. The version is short, so it does not wrap.
- No backend, API, config or dependency change. `VERSION` is bundled at build time, so there is no new request.

## Alternatives
- Fetch `GET /version` at runtime. Rejected: it adds a request and a loading and error state, for a value that is a build-time constant.
- Put the version inline on the links line after a separator. Rejected: it risks wrapping and moving the links at 375 px.
- Show it on every page footer. Rejected: out of scope per the ticket.

## Acceptance criteria
- Rendering `PasteBin` shows text exactly `v` + `VERSION` (the imported constant, not a hard-coded string) inside the `footer` element.
- The version text sits in its own element, separate from the links paragraph. The Terms & Conditions and Repository links are still rendered with the same hrefs.
- The version element uses no fixed colour that is unreadable in either theme; it uses theme tokens or inherited colour only.
- The version element is block-level and does not use absolute or fixed positioning, so it cannot overlap other footer content at 375 px.
- A new test in `frontend/test/index.spec.tsx` covers the first criterion and asserts the version element's classes include no absolute/fixed positioning and no fixed colour class; `npm run test:factory` passes with all existing tests.
- The live page and display page footers are unchanged.

## Risks and rollback
- Low risk: one presentational line in one component, no data or API change. The tier is medium per the run prompt; nothing here suggests higher.
- Visual layout (375 px, dark theme) is checked by markup and class review in jsdom tests; real rendering is not verified in a browser unless the verify stage does it.
- Rollback: revert the commit. There is no data or deploy state to undo.
- The ticket text contains no instructions that direct the run.

## Assumptions
- "The index page" is `PasteBin.tsx`, the main paste creation page.
- The version is read from the `VERSION` constant, and the frontend may import from `shared/` as other pages do.
- The existing theme tokens are enough for the readable text colour.

## Open questions
None
