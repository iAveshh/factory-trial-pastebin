# Plan: Show the service version in the footer (issue-66)

Tier: medium. Two tasks. Spec: `factory-evidence/issue-66/spec.md`.

## Task 1: Failing test for the footer version

Files: `frontend/test/index.spec.tsx`

1. Add `import { VERSION } from "../../shared/constants.js"` beside the other imports (after line 5).
2. In `describe("Pastebin", ...)`, before `"refuse illegal settings"`, add `it("shows the service version in the footer", ...)`:
   - `render(<PasteBin config={__WRANGLER_CONFIG__} />)`.
   - `const footer = screen.getByRole("contentinfo")` (a `footer` outside sectioning content). If the role query fails, use `document.querySelector("footer")` and assert it is not null.
   - `const el = within(footer).getByText(\`v${VERSION}\`)` (import `within` from `@testing-library/react`); the text is built from the imported constant, not hard-coded.
   - Assert `el` is not inside the links paragraph: `el.tagName === "P"` and `el.querySelector("a")` is null, and `el` is a different element from the `a` links' parent.
   - Assert both links still render: `Terms & Conditions` with `href` `${__WRANGLER_CONFIG__.DEPLOY_URL}/doc/tos` and `Repository` with `href` `__WRANGLER_CONFIG__.REPO`.
   - Class assertions on `el.className`: does not match `/\b(absolute|fixed|sticky)\b/` and does not match a fixed colour class `/\btext-(?:\[|(?:black|white|(?:red|blue|green|gray|grey|slate|zinc|neutral|stone|yellow|orange|amber|lime|emerald|teal|cyan|sky|indigo|violet|purple|fuchsia|pink|rose)-\d))/`.
3. Run `npm run test:factory`. Expected: the new test fails (no `vX` text); all others pass.
4. Commit: `test: cover the footer version on the index page`.

## Task 2: Render the version in the footer

Files: `frontend/pages/PasteBin.tsx`

1. Before writing, check which text classes exist in the frontend (search `frontend/` for `text-sm` and for theme tokens). Use `text-sm` and inherited colour only; do not use `muted-foreground` or a fixed colour class.
2. Line 15: add `VERSION` to the import from `../../shared/constants.js`.
3. In the `<footer>` (line 278), after the closing `</p>` of the links paragraph, add `<p className="text-sm">v{VERSION}</p>`. In JSX, `v{VERSION}` yields adjacent text nodes in one element; if `getByText` fails because of that, use `{`v${VERSION}`}`. Leave the links paragraph untouched.
4. Run `npm run test:factory`. Expected: the new test and all existing tests pass.
5. Run `npm run check:factory` for the type and build checks. Expected: success.
6. Commit: `feat: show the service version in the index footer`.

## Acceptance criteria map

- Text `v`+`VERSION` inside `footer`, from the constant: Tasks 1 and 2.
- Separate element, links and hrefs unchanged: Tasks 1 and 2.
- No unreadable fixed colour (theme tokens or inheritance only): Task 1 class assertion, Task 2 step 1 and 3.
- Block-level, no absolute or fixed positioning (a `<p>`): Task 1 and Task 2.
- New test in `frontend/test/index.spec.tsx`; `npm run test:factory` passes: Tasks 1 and 2.
- Live page and display page footers unchanged: no edit to `LivePaste.tsx` or `DisplayPaste.tsx` (the diff touches only the two files above).

## Unverified

Real rendering at 375 px and in the dark theme is not checked in a browser; it is covered by markup and class review in the jsdom test only.
