# Review (issue-149)

Scope: `shared/truncate.ts` and `shared/test/truncate.spec.ts`, the change's two code files, at head `d5df8bb` (last code commit `a844401`). Method: both files and the diff of `a844401` were read by hand; `/code-review` and `/simplify` were not run for a diff of this size.

## Spec compliance

- AC1: `("abcdef", 3)` returns `"abc..."`: met, tested.
- AC2: `("abc", 3)` returns `"abc"`: met, tested.
- AC3: `("", 0)` returns `""`: met, tested.
- AC4: the tests are in `shared/test/truncate.spec.ts`; `npm run test:factory` run in this verify run passed (350 tests in 42 files); `npm run check:factory` passed too.
- Non-goals hold: no caller added.

## Correctness and quality

- `text.length <= max ? text : text.slice(0, max) + "..."` matches the design.
- Known limit from the spec: a cut can split a surrogate pair. Accepted, as lengths are defined as UTF-16 code units.

## Findings

1. Partly resolved (AI reviewer finding f-1, high): the fourth test measured `truncateForLog.toString()`, which coverage instrumentation makes longer. Commit `a844401` makes it read `shared/truncate.ts` from disk instead, which instrumentation does not change. The coverage run itself (`pnpm coverage`) was not run here, so the effect on the client CI is not verified.
2. Open, low: the fourth test "truncateForLog stays a small function" still checks source size (under 200 characters from the `export` line to the end of the file), not behaviour. A longer comment or code added below the function can make it fail. Neither the spec nor the plan asks for it. Not fixed: it was added on purpose in its own commit, so a person should decide whether to keep it. Suggested action: remove that test.
