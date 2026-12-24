# Shorten a long paste name in the middle (KAN-19)

## Problem

Long paste names push other text out of a log line, and there is no helper that shortens them the same way everywhere.

## Goals

- Add `shared/shortenMiddle.ts`, exporting `shortenMiddle(text: string, max: number): string`.
- Keep both the start and the end of a long text, so that it stays recognisable.

## Non-goals

- No use of the helper in the worker or the frontend yet.

## Design

A new pure function in `shared/`, with no dependencies and no change to existing code.

1. If `max < 3`, throw a `RangeError`. This check comes first, so it applies to short texts too.
2. If `text.length <= max`, return `text` unchanged.
3. Otherwise `max - 1` characters are kept: the first `Math.ceil((max - 1) / 2)` of the text, then one `…` (U+2026), then the last `Math.floor((max - 1) / 2)`.

Length is `String.prototype.length` (UTF-16 code units).

Tests go in `shared/test/shortenMiddle.spec.ts`, which the existing "Shared" Vitest project picks up.

## Alternatives

- Cut at the end (`text…`): simpler, but drops the end of the name, such as a file extension. The ticket asks for a cut in the middle.
- Count code points or grapheme clusters: would not split emoji or combined characters, but `max` would no longer match `result.length`, and it adds code the ticket does not ask for.
- CSS truncation, as some frontend views use: it does not apply to log lines.

## Acceptance criteria

1. A text of at most `max` characters is returned unchanged, including a text of exactly `max` characters.
2. A text longer than `max` gives a result of exactly `max` characters, made of the start of the text, one `…` character and the end of the text.
3. When the kept characters cannot be split evenly, the start gets one more than the end: `shortenMiddle("abcdefgh", 6)` returns `"abc…gh"`.
4. A `max` below 3 throws a `RangeError`.
5. Unit tests in `shared/test/` cover each of the criteria 1 to 4.

## Risks and rollback

- A cut can fall inside a surrogate pair (for example an emoji) and leave a broken character in the output. See Open questions.
- Nothing uses the helper yet, so there is no runtime effect. Rollback is reverting the pull request.

## Assumptions

- "Characters" means UTF-16 code units, as counted by `text.length`.
- A `max` below 3 throws even when the text is short enough to be returned unchanged.
- `max` is a whole number; behaviour for fractions or `NaN` is not defined by this change.

## Open questions

- Should characters that take a surrogate pair, such as emoji, be kept whole? This draft does not, and counts UTF-16 code units.
