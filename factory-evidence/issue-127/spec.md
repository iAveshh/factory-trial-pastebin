# Add a POST /api/word-count endpoint (issue-127, #127, KAN-13)

## Problem

People who write scripts against the pastebin want to know how many words a text has before they send it. No endpoint says so.

## Goals

- `POST /api/word-count` on the worker answers with the number of words in the request body.
- Bodies over 1 MiB are refused.
- The text is neither stored nor logged.

## Non-goals

- No frontend change, no sign-in change, no documentation pages, no stored data.
- No other statistics (characters, lines) and no language-aware word splitting.

## Design

- In `worker/index.ts`, `handleNormalRequest` gets a branch for method `POST` and the exact path `/api/word-count`, placed before the general `POST` branch that creates pastes. The counting can live in a small handler under `worker/handlers/`.
- The body is the raw request body, whatever its `Content-Type`. It is read as a stream, chunk by chunk.
- A word is a run of bytes other than space (0x20), tab (0x09), `\r` (0x0D) and `\n` (0x0A). These are ASCII and cannot occur inside a multi-byte UTF-8 character, so the body can be counted byte by byte. A word split across two chunks counts once.
- Size limit: 1048576 bytes is accepted, 1048577 or more is refused. The bytes actually read are counted, so a missing or wrong `Content-Length` does not get around the limit, and reading stops once the limit is passed. The refusal is a `WorkerError(413, ...)` with a message that names the limit, in the worker's usual `Error 413: ...` text form.
- Success is `200` with `{"words":<number>}` and the existing JSON no-store headers. The CORS header is added as for other responses.
- Nothing is written to KV or R2, and the new code has no log calls.
- `GET /api/word-count` needs no change: it falls through to the paste lookup, which answers `404`.

## Alternatives

- Read the whole body, decode it and split with a regular expression: shorter, but it buffers an oversized body before refusing it. Rejected.
- Split on `\s+`: it also treats other characters, such as the non-breaking space, as separators, which the ticket does not allow. Rejected.

## Acceptance criteria

1. `POST /api/word-count` with the body `a b` answers `200` with `{"words":2}` and `Content-Type: application/json`.
2. The body made of two spaces, `a`, two newlines, `b` and a space (`  a\n\nb ` in escaped form) answers `200` with `{"words":2}`.
3. A request with no body, an empty body, and a body of only spaces, tabs, `\r` and `\n` each answer `200` with `{"words":0}`.
4. Tab and `\r` separate words like space and `\n` do, a non-breaking space does not separate words, and a word split across two chunks of a streamed body counts once.
5. A body of exactly 1048576 bytes answers `200`, and a body of 1048577 bytes answers `413`, also when it is streamed with no declared length.
6. A `GET` of `/api/word-count` answers `404` and no word count.
7. Tests cover the criteria above and pass in `npm run test:factory`.

## Risks and rollback

- The endpoint is open to anyone, without sign-in, even where `BASIC_AUTH` protects paste uploads. It stores nothing and reads at most about 1 MiB per request, so the exposure is CPU time for one pass over the body.
- The path is handled before paste creation, so a `POST` to `/api/word-count` no longer reaches the upload handler. No upload uses that path.
- The platform's request logs (`observability` in `wrangler.toml`) still record that a request happened. This change does not alter that setting.
- Rollback: revert the commit. There is no data or migration to undo.

## Assumptions

- "Nothing is logged" means the application code logs nothing; the platform's request logging stays as it is.
- The body is not validated as UTF-8: invalid bytes count as parts of words. A byte order mark is not a separator.
- No authentication is required, since the ticket puts sign-in out of scope.
- `PUT`, `DELETE` and `HEAD` on the path keep their current behaviour.

## Open questions

None
