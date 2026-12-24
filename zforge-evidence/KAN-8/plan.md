# Plan: show the expiry date on the paste page (KAN-8)

Tier: medium. Four tasks, each leaving the tree green. Test command for every task: `npm run test:factory` (builds the frontend, then runs vitest). Final gate also runs `npm run check:factory`. No formatting step: the factory formats the change's files.

## File map
- `frontend/pages/DisplayPasteView.tsx`: new optional prop `expireAt`, new `<p>`.
- `frontend/pages/DisplayPaste.tsx`: seed `expireAt` synchronously from `window.__PASTE_DATA__`, pass it on.
- `worker/pages/display.ts`: pass `expireAt: metaResponse.expireAt` in the server render.
- `frontend/test/displayView.spec.tsx` (new): unit tests for `DisplayPasteView`.
- `frontend/test/display.spec.tsx`: add two `DisplayPaste` tests, reusing its existing setup.
- `worker/test/ssr.spec.ts`: add one SSR test.

## Task 1: `DisplayPasteView` shows the expiry

Covers the criteria: shows `Expires: 2026-12-27 UTC`; absent shows nothing; unparseable shows nothing and does not throw; classes carry no fixed colour or absolute/fixed positioning.

1. Write the failing test first in the new `frontend/test/displayView.spec.tsx`. Follow the setup of `frontend/test/display.spec.tsx`: `stubBrowerFunctions()` in `beforeAll`, `unStubBrowerFunctions()` in `afterAll`, `cleanup()` in `afterEach`, `globalThis.URL.createObjectURL = () => "blob:mock"`, and `__WRANGLER_CONFIG__` as `config`. Add a helper `renderView(extra)` that renders `<DisplayPasteView>` with the minimal props: `isFileBinary={false}`, `guessedEncoding={null}`, `isDecrypted="not encrypted"`, `forceShowBinary={false}`, `setForceShowBinary={() => {}}`, `isLoading={false}`, `name="abcd"`, `config={__WRANGLER_CONFIG__}`, plus `pasteFile={new File(["hi"], "a.txt")}` and `pasteContentBuffer={new TextEncoder().encode("hi")}`, spread with `extra`. Tests:
   - `expireAt="2026-12-27T10:00:00.000Z"`: `screen.getByText("Expires: 2026-12-27 UTC")` is in the document. Take the element and assert that its `className` has no match for `/\b(absolute|fixed)\b/` and none for `/\b(text|bg|border)-(red|green|blue|black|white|yellow|orange|purple|pink)/`. It does contain `text-gray-500` and `text-sm`.
   - the same expiry with `isLoading={true}` and no `pasteFile` (no caption row at all): `Expires: 2026-12-27 UTC` still shows, so the line is independent of the content.
   - no `expireAt`: `screen.queryByText(/Expires/)` is null.
   - `expireAt="not a date"` and `expireAt=""`: `render` does not throw and `queryByText(/Expires/)` is null.
2. Run `npm run test:factory`. Expected: the new test file fails (no `Expires` text; for the first test, `getByText` throws), and every other test passes.
3. Implement in `frontend/pages/DisplayPasteView.tsx`: add `expireAt?: string` to `DisplayPasteViewProps` and destructure it. Compute above the `return`:
   ```tsx
   const expireTime = expireAt ? new Date(expireAt) : undefined
   const expireDate = expireTime && !Number.isNaN(expireTime.getTime()) ? expireTime.toISOString().slice(0, 10) : null
   ```
   Render directly after the heading row `</div>` (the `flex flex-row my-4 items-center justify-between` block) and before the `my-4` box wrapper: `{expireDate && <p className="text-sm text-gray-500">{`Expires: ${expireDate} UTC`}</p>}`. Keep the template literal as one string so the text is a single node.
4. Run `npm run test:factory`. Expected: all pass, including the new tests.
5. Commit: `Show the expiry date in DisplayPasteView (KAN-8)`.

## Task 2: wire the server render

Covers: the server-rendered HTML of a small unencrypted paste contains `Expires: ` and the date of the paste's expiry.

1. Write the failing test first in `worker/test/ssr.spec.ts`, inside the `SSR Display Page` describe: upload `{ c: "expiry check" }`, fetch `${BASE_URL}/d/${name}`, read the HTML. Follow the existing test's handling of the known Workers-test limitation: if the HTML contains `__PASTE_DATA__` (SSR succeeded), parse the embedded JSON with the same regex as the existing test, take `metadata.expireAt`, and expect the HTML to contain `Expires: ${expireAt.slice(0, 10)} UTC`. Also expect `expireAt` to be a valid date first. Otherwise (CSR fallback), the test asserts nothing about expiry and the final output says that the SSR path was not exercised in the test environment. Do not invent a different way to run it.
2. Run `npm run test:factory`. Expected: the new test fails when SSR succeeds (no `Expires` in the HTML); if the test environment falls back to CSR it passes vacuously, so Task 1 tests carry the behaviour and Task 3 covers the hydration side.
3. Implement in `worker/pages/display.ts`: add `expireAt: metaResponse.expireAt,` to the props object of `DisplayPasteView` (next to `filename: urlFilename`).
4. Run `npm run test:factory`. Expected: all pass.
5. Commit: `Pass the paste expiry to the server-rendered display page (KAN-8)`.

## Task 3: `DisplayPaste` seeds the expiry synchronously

Covers: with `window.__PASTE_DATA__.metadata.expireAt` set the page shows `Expires: <date>`; on the client-only fetch path it shows none; the first render already has it, which is what keeps hydration matching.

1. Write the failing tests first in `frontend/test/display.spec.tsx`, next to the existing "hydrates from SSR-injected `__PASTE_DATA__`" test, reusing its structure (`SerializedPasteData`, `window.__PASTE_DATA__ = injected`, `vi.stubGlobal("location", ...)`, `render(<DisplayPaste config={__WRANGLER_CONFIG__} />)`):
   - "shows the expiry date from `__PASTE_DATA__`": `metadata.expireAt = "2026-12-27T10:00:00.000Z"`. After `findByRole("article")`, expect `screen.getByText("Expires: 2026-12-27 UTC")` in the document. A second test, "renders the expiry on the first render": with the same `window.__PASTE_DATA__` and stubbed `location`, `renderToString(<DisplayPaste config={__WRANGLER_CONFIG__} />)` (from `react-dom/server`) must contain `Expires: 2026-12-27 UTC`. `renderToString` runs no effects, so this proves the value is seeded by state on the first render, which is what hydration needs. This is the required hydration assertion. If `renderToString` of `DisplayPaste` throws under jsdom because of a child component, wrap the same check around `DisplayPasteView` with `expireAt` passed through a small test component that mirrors the seed line (`useState(() => window.__PASTE_DATA__?.metadata.expireAt)`), and say so in the final output.
   - "shows no expiry on the client-only path": no `__PASTE_DATA__`, mock text paste with `mockPaste`, as in the first existing test; after `findByRole("article")` expect `screen.queryByText(/Expires/)` to be null.
   - The existing test with `expireAt: ""` keeps passing (invalid shows nothing); add `expect(screen.queryByText(/Expires/)).toBeNull()` to it.
2. Run `npm run test:factory`. Expected: the two new expiry tests fail (first: no `Expires` text, because `DisplayPaste` does not pass `expireAt` yet; the second already passes), everything else passes.
3. Implement in `frontend/pages/DisplayPaste.tsx`: add `const [expireAt] = useState<string | undefined>(() => window.__PASTE_DATA__?.metadata.expireAt)` with the other state, and pass `expireAt={expireAt}` to `DisplayPasteView`. Guard `window` access with `typeof window !== "undefined"` only if the `renderToString` test above fails in this environment; the page already uses `window` and `location` unguarded in the same component.
4. Run `npm run test:factory`. Expected: all pass.
5. Commit: `Seed the paste expiry on the first client render (KAN-8)`.

## Task 4: full verification

1. Run `npm run test:factory`. Expected: exit 0, all existing and new tests pass.
2. Run `npm run check:factory`. Expected: exit 0 (eslint and tsc clean; `expireAt?: string` matches `MetaResponse.expireAt`).
3. No commit unless the checks forced a fix; if one was needed, commit it as `Fix checks for the expiry line (KAN-8)`.

## Criteria map
- Shows `Expires: 2026-12-27 UTC`: Task 1, Task 3.
- Absent: no text: Task 1, Task 3 (client-only path).
- Unparseable: no text, no throw: Task 1 (`"not a date"`, `""`), Task 3 (existing `expireAt: ""` test).
- `DisplayPaste` with and without `__PASTE_DATA__`: Task 3.
- SSR HTML contains `Expires: <date>`: Task 2, with the stated test-environment limit.
- No fixed colour, no absolute/fixed positioning: Task 1 class assertions.
- Reuse the `display.spec.tsx` setup: Task 3.
- `npm run test:factory` passes: Task 4.

## Risks
- The Workers test environment can fall back to client rendering (see the comment in `worker/test/ssr.spec.ts`), so the SSR assertion may not run there. The `renderToString` check in Task 3 covers the server and first-client render text. Real hydration in a browser is not run.
- The ticket is a factory acceptance test: make no change beyond the files listed.
