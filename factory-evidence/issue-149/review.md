# Review (issue-149)

Scope: `shared/truncate.ts` and `shared/test/truncate.spec.ts`, the change's two code files, at head `85351cf`, including commit `0b23acc` (the source-size test replaced by a side-effects test). Method: both files, the diff of `0b23acc` and the coverage provider's instrumentation code were read by hand; `/code-review` and `/simplify` were not run for a diff of this size.

## Spec compliance

- AC1: `("abcdef", 3)` returns `"abc..."`: met, tested.
- AC2: `("abc", 3)` returns `"abc"`: met, tested.
- AC3: `("", 0)` returns `""`: met, tested.
- AC4: the tests are in `shared/test/truncate.spec.ts`; `npm run test:factory` run on this code passed (350 tests in 42 files); `npm run check:factory` passed too.
- Non-goals hold: no caller added.

## Correctness and quality

- `text.length <= max ? text : text.slice(0, max) + "..."` matches the design.
- Known limit from the spec: a cut can split a surrogate pair. Accepted, as lengths are defined as UTF-16 code units.

## Findings

1. Resolved (medium, commit `85351cf`): the side-effects test of `0b23acc` compared all global names before and after loading `truncate.ts`. In a coverage run the instrumented module creates `globalThis.__VITEST_COVERAGE__` on load, so the test was expected to fail `pnpm coverage` in the client CI. The test now leaves out that one name. Found and checked by reading the code; the coverage run itself was not run here.
2. Resolved (AI reviewer findings f-1 and f-2): the source-size test no longer exists (`0b23acc`).
3. Open, low: the fourth test is not one of the cases the ticket, spec and plan list. It checks only that loading the module adds or removes no enumerable global name, which is narrower than "no side effects". Kept, as it was put there on purpose; removing it is the simpler alternative.
