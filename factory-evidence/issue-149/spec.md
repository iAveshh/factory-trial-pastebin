# Shorten long strings for log lines (issue-149, #149, KAN-14)

## Problem

Log lines of the worker print long strings in full, which makes them hard to read.

## Goals

- Add a helper `truncateForLog(text: string, max: number): string` in the new file `shared/truncate.ts` that shortens long strings.
- Cover it with tests in the new file `shared/test/truncate.spec.ts`.

## Non-goals

- Calling the helper anywhere, including in the worker's log lines.
- Changes to the worker, the frontend, documentation pages or any existing file.
- Handling a `max` that is negative, fractional, `NaN` or infinite.

## Design

`shared/truncate.ts` exports one pure function, `truncateForLog(text, max)`:

- When `text.length <= max`, it returns `text` unchanged.
- Otherwise it returns `text.slice(0, max)` followed by the three characters `...`.

Lengths are JavaScript string lengths (UTF-16 code units). A shortened result is therefore `max + 3` long. The function has no imports and no side effects.

`shared/test/truncate.spec.ts` follows the style of the other specs in `shared/test/`. The existing Vitest configuration already includes `shared/test/**/*.spec.ts`, and `tsconfig.json` includes `shared/**/*`, so no configuration changes.

## Alternatives

- Count `...` within `max`: rejected, the ticket asks for the first `max` characters followed by `...`.
- Cut by Unicode code point or grapheme: rejected, the ticket defines lengths as JavaScript string lengths.
- Write the shortening inline at each log call: rejected, the ticket asks for a helper, and no call site changes in this ticket.

## Acceptance criteria

1. `truncateForLog("abcdef", 3)` returns `"abc..."`.
2. `truncateForLog("abc", 3)` returns `"abc"`.
3. `truncateForLog("", 0)` returns `""`.
4. Tests in `shared/test/truncate.spec.ts` cover criteria 1 to 3 and pass in `npm run test:factory`.

## Risks and rollback

- Nothing calls the helper, so runtime behaviour does not change. Rollback is reverting the pull request, which removes the two new files.
- A cut can split a surrogate pair and leave a lone surrogate before `...`. This follows from the ticket's length definition and matters only once a caller exists.
- The ticket says it is a factory test ticket that will be closed without a merge. This changes nothing in how the stages and gates run.

## Assumptions

- A named export is used, as in the other `shared/` modules.

## Open questions

None
