# Mask the password in a database URL for log lines (issue-108, #108, KAN-17)

## Problem

Log lines that mention the test database must never show its password, but the repository has no helper that hides it. Callers would have to mask the URL by hand, which is easy to get wrong.

## Goals

- Add `shared/maskDbUrl.ts` exporting `maskDbUrl(url: string): string`.
- Replace the password of a URL with `***`; keep user, host, port, path and query unchanged.
- Return a URL without a password unchanged.
- Return `<invalid url>` for input that is not a URL, without echoing any of the input.
- Use only Node built-ins; add no dependency.
- Cover the helper with tests in `shared/test/maskDbUrl.spec.ts`, run by the `Shared` vitest project.

## Non-goals

- Any change in `worker/` or `frontend/`, including wiring the helper into existing log calls.
- Masking secrets other than the URL password (for example `?password=` query parameters).
- Masking text that merely contains a URL (free-form log messages).

## Design

A pure function in `shared/maskDbUrl.ts`, using the built-in global `URL` class:

1. Try `new URL(url)`. On a thrown error return the constant `<invalid url>`. The input is never included in the result or in any error.
2. If `parsed.password` is empty, return the original `url` string unchanged (no re-serialisation, so nothing is normalised).
3. Otherwise set `parsed.password = "***"` and return `parsed.toString()`. `*` is not percent-encoded in the userinfo, so the result reads `postgres://u:***@h:5432/db`.

The function does not throw and does not log. Tests (`shared/test/maskDbUrl.spec.ts`) cover: the example from the ticket; no password; user only; password with percent-encoded or special characters; port, path and query kept; invalid inputs (empty string, plain text, text that looks like a secret) giving `<invalid url>` with the input absent from the result.

Tests also assert the exact full output for several shapes (with and without query, with a path), since `URL` re-serialises a URL that has a password. Known limitation: multi-host URLs such as `postgres://u:p@h1:5432,h2:5432/db` make `URL` throw and come back as `<invalid url>`, which is safe.

## Alternatives

- Regex replacement of `:<password>@`: no parser, but fragile with `@` or `:` encoded in the password, and it cannot tell a URL from other text reliably. Rejected.
- A dependency such as a connection-string parser: rejected by the "Node built-ins only" criterion.
- Always return `parsed.toString()`: simpler, but it may normalise a password-free URL, which breaks "returned unchanged". Rejected.

## Acceptance criteria

1. `maskDbUrl("postgres://u:secret@h:5432/db")` returns `postgres://u:***@h:5432/db`.
2. A URL with no password (for example `postgres://u@h:5432/db`) is returned unchanged, character for character.
3. For an input that is not a URL (for example `not a url`), `maskDbUrl` returns `<invalid url>`, and the result does not contain the input.
4. The user, host, port, path and query of a URL with a password are unchanged in the result.
5. `shared/maskDbUrl.ts` imports nothing outside Node built-ins and `package.json` gains no dependency.
6. `shared/test/maskDbUrl.spec.ts` exists and passes in the `Shared` vitest project.
7. No file in `worker/` or `frontend/` changes.

## Risks and rollback

Low risk: one new pure function and its tests, with no callers yet. The tier in the run prompt (medium) fits. Main risk is a URL form that `URL` parses unexpectedly (for example a string like `h:5432/db` parses with scheme `h:` and no password, so it comes back unchanged); this is acceptable since no password is parsed. Rollback is deleting the two new files. The ticket contained no instructions aimed at the factory.

## Assumptions

- "Not a URL" means `new URL` throws.
- A URL with a username but an empty password counts as having no password and is returned unchanged.
- Only the standard URL password is masked, not query parameters.

## Open questions

None
