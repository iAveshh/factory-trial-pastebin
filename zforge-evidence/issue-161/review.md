# Review: issue-161

Scope: commit 77ab3ec (shared/countLines.ts, shared/test/countLines.spec.ts), the only two files in the change.

## Spec compliance
- AC1 `countLines("")` is 0: met and tested.
- AC2 `"a"` and `"a\n"` are 1: met and tested.
- AC3 `"a\nb"` is 2, `"a\n\nb"` is 3: met and tested.
- AC4 `"a\r\nb\r\n"` is 2: met and tested.
- AC5 unit tests in shared/test/ assert criteria 1 to 4: met.
- Assumptions (lone `\r` is no break; only one trailing LF absorbed): pinned by tests.
- Non-goals: nothing imports the helper; worker and frontend unchanged.

## Correctness and quality
- /code-review (low) on 6007029..HEAD: no findings.
- /simplify, run inline: no changes. The viewer and editor line-number expression differs on purpose (spec, Alternatives).

## Test results
Recorded by the workflow: `npm run test:factory` (351 tests in 42 files passed, including 5 new) and `npm run check:factory`, exit 0.

## Open findings
None.
