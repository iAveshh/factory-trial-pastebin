# Review KAN-8

Tests: `npm run test:factory && npm run check:factory` exited 0 (test-result.json).

## Spec compliance
- Expires line with valid expireAt: covered in displayView.spec.tsx and display.spec.tsx.
- No line when absent or invalid: covered (view spec; DisplayPaste client-only path test).
- First-render match: renderToString test on DisplayPaste, seeded via lazy useState.
- Worker SSR contains the date: worker/test/ssr.spec.ts.
- Class assertions (no fixed colour, no absolute/fixed positioning): in displayView.spec.tsx.

## Findings
- None open. Date uses toISOString().slice(0,10) after validation, so it is deterministic on server and client.
- Diff is limited to the display view, page, SSR wiring and tests. No unrelated changes.
