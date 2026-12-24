# Count the lines of a paste (issue-161, #161, KAN-20)

## Problem

Log lines and list views want to state how many lines a text paste has, but no shared helper counts lines, so each place would count in its own way.

## Goals

- Add `shared/countLines.ts`, exporting `countLines(text: string): number`.
- Cover its behaviour with unit tests in `shared/test/`.

## Non-goals

- No use of the helper in the worker or the frontend yet.
- No change to the line numbers shown by the existing code viewer and editor.

## Design

`countLines` is a pure function with no dependencies, placed in `shared/` so that the worker and the frontend can both import it later.

- The empty string has 0 lines.
- Otherwise the line feed character (`\n`) is the only line break. A `\r\n` pair holds one line feed, so it counts as one break without special handling.
- A single line feed at the very end of the text ends the last line and does not start a new one. The count is the number of line feeds, plus one if the text does not end with a line feed.

It can be done in one pass over the string without copying the text. Tests go in `shared/test/countLines.spec.ts`, which the existing vitest project for `shared/test/**/*.spec.ts` already picks up. The tests also pin the behaviours listed under Assumptions.

## Alternatives

- Reuse the expression in `frontend/components/CodeView.tsx` and `CodeEditor.tsx` (number of line feeds plus one): rejected, because it gives 1 for the empty string and 2 for `"a\n"`, against the ticket.
- Split on `/\r\n|\r|\n/`: rejected, because it would also treat a lone `\r` as a break, which the ticket does not ask for, and it builds an array of all lines only to count them.

## Acceptance criteria

1. `countLines("")` returns 0.
2. `countLines("a")` returns 1 and `countLines("a\n")` returns 1.
3. `countLines("a\nb")` returns 2 and `countLines("a\n\nb")` returns 3.
4. `countLines("a\r\nb\r\n")` returns 2.
5. Unit tests in `shared/test/` assert each of the statements in criteria 1 to 4.

## Risks and rollback

The change adds one new module and its test, and nothing imports the module yet, so runtime behaviour does not change. Rollback is reverting the pull request.

The helper will disagree with the line numbers in the code viewer for text ending in a newline. Whoever adopts it in the frontend later needs to decide whether that matters. `shared/markdown.ts` also counts line feeds, by its own rule, for the code-block gutter.

## Assumptions

- A lone `\r` (without `\n`) is not a line break.
- Only one trailing newline is absorbed: `countLines("\n")` returns 1 and `countLines("a\n\n")` returns 2.

## Open questions

None
