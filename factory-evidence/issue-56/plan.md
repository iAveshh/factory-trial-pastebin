# Plan: GET /limits endpoint (issue-56, #56)

## Overview
Add a `GET /limits` branch in `handleNormalRequest` returning `{ maxExpirationSeconds, maxPasteBytes }` as numbers, derived from `parseExpiration(env.MAX_EXPIRATION)` and `parseSize(env.R2_MAX_ALLOWED)`. One task, one commit, so the tree is green after it (the failing-test run is a local step, never committed). Test command: `npm run test:factory`; check command: `npm run check:factory`. No formatting step (the factory formats the change's files).

## Task 1: Add GET /limits, tests first

### Step 1: Write the failing tests
Files: create `worker/test/limits.spec.ts`, modelled on `worker/test/version.spec.ts`.

Tests:
1. `GET /limits` answers 200. The body parses as JSON with exactly the keys `maxExpirationSeconds` and `maxPasteBytes`. Both values are `Number.isInteger` and > 0, and neither is a string. Headers are `Content-Type: application/json` and `Cache-Control: no-store`. The values equal `parseExpiration(env.MAX_EXPIRATION)` and `parseSize(env.R2_MAX_ALLOWED)` (import both from `../../shared/parsers.js`, and `env` from `cloudflare:test`).
2. A modified env follows the settings. Call `worker.fetch(new Request(`${BASE_URL}/limits`), { ...env, MAX_EXPIRATION: "2d", R2_MAX_ALLOWED: "1K" }, ctx)`, using the same worker import as `worker/test/mpuErrors.spec.ts`. Expect `maxExpirationSeconds` to equal `parseExpiration("2d")` and `maxPasteBytes` to equal `parseSize("1K")`. Confirm both strings are accepted by the parsers first; if not, pick values they accept that differ from the defaults.
3. `GET /limits?x=1` returns 200 with a body identical to the plain request.
4. `GET /limits/` is not special-cased. Capture the status on the unchanged worker first (as `/version/` does, 404), assert that status, and assert the body is not the limits JSON.
5. Non-GET methods keep their pre-change status codes. Measure POST, PUT, DELETE and HEAD on `/limits` on the unchanged worker before the implementation, hard-code them as a `Record<string, number>` (`/version` shows POST 400, PUT 400, DELETE 404, HEAD 404, but measure for `/limits`), and assert them.

Run: `npm run test:factory`.
Expected: tests 1 to 3 fail (the unchanged worker answers `/limits` with 404); tests 4 and 5 pass because they pin the baseline; the rest of the suite passes. Do not commit yet.

### Step 2: Implement
Files: modify `worker/index.ts`.
- Change the import on line 2 to `import { ParseError, parseExpiration, parseSize } from "../shared/parsers.js"`.
- In `handleNormalRequest`, directly after the `/version` branch, add:
  ```ts
  if (request.method === "GET" && new URL(request.url).pathname === "/limits") {
    return new Response(
      JSON.stringify({
        maxExpirationSeconds: parseExpiration(env.MAX_EXPIRATION)!,
        maxPasteBytes: parseSize(env.R2_MAX_ALLOWED)!,
      }),
      { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } },
    )
  }
  ```
- Other methods and paths fall through unchanged.
- Optional if cheap: add a short `GET /limits` line to the API doc source used by `worker/pages/docs.ts`. Skip it if it risks the existing docs tests.

### Step 3: Verify and commit
Run: `npm run test:factory`.
Expected: all tests pass, including the new `limits.spec.ts`.
Run: `npm run check:factory`.
Expected: exits 0.
Commit: `feat: add GET /limits endpoint`

## Acceptance criteria mapping
- 200 and numeric fields: test 1, step 2.
- Whole numbers > 0, exactly two keys, no strings: test 1.
- Values equal the parsers' output, and follow a modified env: tests 1 and 2.
- Headers: test 1.
- `?x=1`, `/limits/`, non-GET methods: tests 3, 4 and 5.
- Existing tests pass, with a new test file following `version.spec.ts`: steps 1 and 3.
