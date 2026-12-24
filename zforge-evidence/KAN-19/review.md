# Review of KAN-19

Scope: `shared/shortenMiddle.ts` and `shared/test/shortenMiddle.spec.ts`. Reviewed with /code-review (low) and by reading the diff against the spec.

## Spec compliance

- AC1 met: a text of length at most max is returned as is (tested with empty, shorter and exact length).
- AC2 met: a longer text gives start, one "…", end, with max characters in total.
- AC3 met: the start gets the extra character; the ticket example is a test.
- AC4 met: max below 3 throws RangeError, checked before the length, so short texts throw too.
- AC5 met: each of AC1 to AC4 has a test.

The diff matches the plan. No unrelated source changes, no dead code. Nothing else uses the helper, as the ticket asks.

## Findings

1. Nit, open: a non-integer or NaN max passes the guard. max = 3.5 gives 4 code units; NaN gives "…" followed by the whole text. Not fixed: the approved spec assumes max is a whole number and leaves this behaviour undefined. There is no caller yet.
2. Known limit, open: a cut can split a surrogate pair (for example an emoji). The spec records this and counts UTF-16 code units.

/simplify was not run: the function is a few lines and reading it showed nothing to simplify.
