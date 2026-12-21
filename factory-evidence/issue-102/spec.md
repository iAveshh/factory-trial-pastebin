# Add a POST /api/word-count endpoint (issue-102, #102, KAN-16)

## Problem

People who paste text cannot see how many words it has before they save it. The frontend has no cheap way to ask the server for a word count.

## Goals

- Add `POST /api/word-count` to the worker. It takes JSON `{ "text": "<string>" }` and answers `200` with `{ "words": <number> }`.
- Reject bad input with clear status codes and messages that name the field.

## Non-goals

- Any change to the frontend, sign-in or storage.
- Counting words in stored pastes.
- Language-aware word segmentation (CJK and similar).

## Design

- Add a branch in `handleNormalRequest` in `worker/index.ts`, before the generic `POST` fallthrough to `handlePostOrPut`. It matches `POST` with pathname `/api/word-count` and calls a new handler `handleWordCount` in `worker/handlers/handleWordCount.ts`.
- Handler steps:
  1. Parse the body as JSON. On a parse failure, throw `WorkerError(400, "request body must be JSON with a string field \"text\"")`.
  2. If the parsed value is not an object or `text` is not a string, throw `WorkerError(400, "field \"text\" must be a string")`.
  3. If `text.length` exceeds 10,000, throw `WorkerError(413, "field \"text\" is too long: at most 10000 characters")`.
  4. Count words as the non-empty runs of non-whitespace characters, `text.split(/\s+/).filter(Boolean).length`. An empty or blank text gives 0.
  5. Answer `200` with `{"words": n}`, `Content-Type: application/json` and `Cache-Control: no-store` (the existing `JSON_NO_STORE_HEADERS`).
- The existing top-level error handler in `handleRequest` already turns `WorkerError` into `Error <code>: <message>` with CORS headers, so the handler adds no new error plumbing.
- The size check runs on the parsed string. The body is read in full first, as the other handlers do; the endpoint adds no new body-size limit.
- Tests go in `worker/test/wordCount.spec.ts`, in the style of `ping.spec.ts`. They run in `npm run test:factory`.

## Alternatives

- Count words on the client. This is rejected because the ticket asks for a server endpoint.
- Count with `Intl.Segmenter`. This is rejected as heavier than needed for a cheap check, and word segmentation is a non-goal.
- Reject a request body over 10,000 bytes before parsing. This is rejected because the ticket limits the text, not the body, and JSON escaping makes the two differ.

## Acceptance criteria

1. `POST /api/word-count` with `{ "text": "hello big world" }` answers `200` and the JSON body `{ "words": 3 }`.
2. Runs of mixed whitespace (spaces, tabs, newlines) count as one separator, and leading or trailing whitespace is ignored. An empty or blank `text` answers `{ "words": 0 }`.
3. A body that is not valid JSON answers `400`, and the message names the field `text`.
4. A JSON body that is `null` or an array, or has no `text` field, or has a non-string `text` (number, null, array, object), answers `400`, and the message names the field `text`.
5. A `text` longer than 10,000 characters answers `413` with a clear message. A `text` of exactly 10,000 characters answers `200`.
6. The new tests cover the 200, 400 and 413 cases and pass in `npm run test:factory`.
7. `/health`, `/version`, `/ping`, `/limits` and the existing paste POST behaviour are unchanged.

## Risks and rollback

- The tier is medium and the change looks that size: one new route and one handler in `worker/**`, with no storage, auth or frontend change.
- The route precedes the generic POST handler. A paste created at the path `/api/word-count` would now be shadowed. This is unlikely and acceptable for an `/api/` prefix.
- The endpoint is unauthenticated, like `/ping`. It stores nothing and the work is linear in the text, which is capped. A large body is still read before the cap applies, as for other POST routes.
- Rollback: revert the commit. Nothing depends on the endpoint yet.

## Assumptions

- "Longer than 10,000" means more than 10,000 characters, measured as the JavaScript string length (UTF-16 code units).
- A word is a run of non-whitespace characters, with whitespace as defined by the JavaScript `\s` class.
- Error bodies use the worker's existing plain-text format `Error <code>: <message>`. The ticket asks for a clear message, not a JSON error.
- The Jira id KAN-16 comes from the ticket's "Jira ticket" field.

## Open questions

- Should the limit count Unicode code points or bytes rather than UTF-16 units? The spec assumes UTF-16 units.
