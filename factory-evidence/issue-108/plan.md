# Plan: mask the password in a database URL (issue-108)

Tier: medium. Two new files, no production callers. Test command `npm run test:factory`, build command `npm run check:factory`. No formatting step (the factory formats).

## Task 1: failing tests for `maskDbUrl` (criteria 1, 2, 3, 4, 6)

Files: create `shared/test/maskDbUrl.spec.ts`. Import style follows `shared/test/mime.spec.ts`: `import { describe, expect, it } from "vitest"` and `import { maskDbUrl } from "../maskDbUrl.js"`.

Tests to write first:
- Ticket example: `postgres://u:secret@h:5432/db` gives exactly `postgres://u:***@h:5432/db`.
- Exact full output with a path and query: `postgres://u:secret@h:5432/db?sslmode=require` gives `postgres://u:***@h:5432/db?sslmode=require`. A URL with a password and no path gives its exact serialised form (`postgres://u:***@h:5432`, with no added slash, for a non-special scheme).
- Password-free URLs are returned character for character: `postgres://u@h:5432/db`, `postgres://h:5432/db`, a user with an empty password (`postgres://u:@h:5432/db`), and a URL with odd formatting such as an uppercase scheme or host, to show there is no normalisation.
- Percent-encoded and special-character passwords (`p%40ss%3Aword`, `a!b$c`) are masked and the original password text is absent from the result.
- User, host, port, path and query are kept: parse the result with `new URL` and compare `username`, `hostname`, `port`, `pathname`, `search` against the input's.
- Invalid inputs (`""`, `not a url`, `hunter2-secret-token`) return `<invalid url>`, and the result does not contain the input. The multi-host URL `postgres://u:p@h1:5432,h2:5432/db` also returns `<invalid url>`, without `p` appearing in it.
- The function never throws for these inputs.

Command: `npm run test:factory`. Expected: the new spec fails because `../maskDbUrl.js` does not exist. The existing specs still pass.
Commit message: `test: cover maskDbUrl (issue-108)`

## Task 2: implement `shared/maskDbUrl.ts` (criteria 1 to 5)

Create `shared/maskDbUrl.ts`. It has no imports and uses only the global `URL`.

```ts
const INVALID_URL = "<invalid url>"
const MASK = "***"

export function maskDbUrl(url: string): string {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return INVALID_URL
  }
  if (parsed.password === "") return url
  parsed.password = MASK
  return parsed.toString()
}
```

The catch does not bind the error, so nothing from the input can leak. If a task 1 expectation differs from the real `URL` serialisation (for example the no-path case), correct the test's expected string to the observed serialisation, but only where it still keeps user, host, port, path and query unchanged and the password masked.

Command: `npm run test:factory`. Expected: all tests pass, including `shared/test/maskDbUrl.spec.ts` in the `Shared` project.
Commit message: `feat: add maskDbUrl to hide a database URL password in logs (issue-108)`

## Task 3: final checks (criteria 5, 6, 7)

- Run `npm run check:factory` (the build command). Expected: passes. If it reports a type error in the new files, fix it in those files.
- Run `git status` and `git diff --name-only` against the base. Expected: only `shared/maskDbUrl.ts` and `shared/test/maskDbUrl.spec.ts` are new. Nothing in `worker/` or `frontend/` changes, and `package.json` and the lockfile are untouched.

Commit: none needed unless task 3 required a fix, in which case `fix: satisfy check for maskDbUrl (issue-108)`.

## Criteria map

| Criterion | Task |
| --- | --- |
| 1 example masks | 1, 2 |
| 2 no password unchanged | 1, 2 |
| 3 invalid input gives `<invalid url>` | 1, 2 |
| 4 user, host, port, path, query kept | 1, 2 |
| 5 built-ins only, no dependency | 2, 3 |
| 6 spec exists and passes in `Shared` | 1, 2 |
| 7 no `worker/` or `frontend/` change | 3 |

## Unverified

Nothing is left unverified. The helper has no callers, so there is no integration to test.
