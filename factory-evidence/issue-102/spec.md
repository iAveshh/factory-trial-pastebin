# Add a POST /api/word-count endpoint (issue-102, #102, KAN-16)

## Problem

People who paste text cannot see how many words it has before they save it. The frontend has no cheap way to ask the server for a word count.

## Goals

- Add `POST /api/word-count` to the worker. It takes JSON `{ "text": "<string>" }` and answers `200` with `{ "words": <number> }`.
- Define a word precisely: a word is a run of non-whitespace characters. Empty or blank text gives 0 words.
- Reject bad input with clear status codes and messages that name the field.

## Non-goals

- Any change to the frontend, sign-in or storage.
- Counting words in stored pastes.
- Language-aware word segmentation (CJK and similar).
- Measuring the limit in code points or bytes. The limit is in UTF-16 code units.

## Design

- Add a branch in `handleNormalRequest` in `worker/index.ts`, before the generic `POST` fallthrough to `handlePostOrPut`. It matches `POST` with pathname `/api/word-count` and calls a new handler `handleWordCount` in `worker/handlers/handleWordCount.ts`.
- Definition of a word: a maximal run of non-whitespace characters, with whitespace as the JavaScript `\s` class. Any run of whitespace (spaces, tabs, newlines, other `\s` characters) is one separator. Leading and trailing whitespace is ignored. Empty text or text that is only whitespace has no such run, so it gives 0 words.
- Handler steps:
  1. Parse the body as JSON. On a parse failure, throw `WorkerError(400, "request body must be JSON with a string field \"text\"")`.
  2. If the parsed value is not an object or `text` is not a string, throw `WorkerError(400, "field \"text\" must be a string")`.
  3. If `text.length` (UTF-16 code units) exceeds 10,000, throw `WorkerError(413, "field \"text\" is too long: at most 10000 characters")`.
  4. Count words as the non-empty runs of non-whitespace characters, `text.split(/\s+/).filter(Boolean).length`. An empty or blank text gives 0.
  5. Answer `200` with `{"words": n}`, `Content-Type: application/json` and `Cache-Control: no-store` (the existing `JSON_NO_STORE_HEADERS`).
- The existing top-level error handler in `handleRequest` already turns `WorkerError` into `Error <code>: <message>` with CORS headers, so the handler adds no new error plumbing.
- The size check runs on the parsed string. The body is read in full first, as the other handlers do; the endpoint adds no new body-size limit.
- Tests go in `worker/test/wordCount.spec.ts`, in the style of `ping.spec.ts`. They run in `npm run test:factory`.

## Alternatives

- Count words on the client. This is rejected because the ticket asks for a server endpoint.
- Count with `Intl.Segmenter`. This is rejected as heavier than needed for a cheap check, and word segmentation is a non-goal.
- Reject a request body over 10,000 bytes before parsing. This is rejected because the ticket limits the text, not the body, and JSON escaping makes the two differ.
- Measure the limit in code points or bytes. This is rejected: the requester chose UTF-16 code units, which is the JavaScript string length and the cheapest to check.

## Acceptance criteria

1. `POST /api/word-count` with `{ "text": "hello big world" }` answers `200` and the JSON body `{ "words": 3 }`.
2. A word is a run of non-whitespace characters: runs of mixed whitespace (spaces, tabs, newlines) count as one separator, and leading or trailing whitespace is ignored.
3. An empty `text` (`""`) and a blank `text` (only whitespace, such as `"  \n\t "`) answer `200` and `{ "words": 0 }`.
4. A body that is not valid JSON answers `400`, and the message names the field `text`.
5. A JSON body that is `null` or an array, or has no `text` field, or has a non-string `text` (number, null, array, object), answers `400`, and the message names the field `text`.
6. A `text` longer than 10,000 UTF-16 code units (JavaScript string length) answers `413` with a clear message. A `text` of exactly 10,000 code units answers `200`.
7. The new tests cover the 200, 400 and 413 cases and pass in `npm run test:factory`.
8. `/health`, `/version`, `/ping`, `/limits` and the existing paste POST behaviour are unchanged.

## Risks and rollback

- The tier is medium and the change looks that size: one new route and one handler in `worker/**`, with no storage, auth or frontend change.
- The route precedes the generic POST handler. A paste created at the path `/api/word-count` would now be shadowed. This is unlikely and acceptable for an `/api/` prefix.
- The endpoint is unauthenticated, like `/ping`. It stores nothing and the work is linear in the text, which is capped. A large body is still read before the cap applies, as for other POST routes.
- Because the limit counts UTF-16 units, a text with many astral characters (such as emoji) counts two units each, so it hits the limit at fewer visible characters. This is accepted.
- Rollback: revert the commit. Nothing depends on the endpoint yet.

## Assumptions

- "Longer than 10,000" means more than 10,000 characters, measured as the JavaScript string length (UTF-16 code units), as the requester confirmed.
- A word is a run of non-whitespace characters, with whitespace as defined by the JavaScript `\s` class. Empty or blank text gives 0 words.
- Error bodies use the worker's existing plain-text format `Error <code>: <message>`. The ticket asks for a clear message, not a JSON error.
- The Jira id KAN-16 comes from the ticket's "Jira ticket" field.

## Open questions

None
