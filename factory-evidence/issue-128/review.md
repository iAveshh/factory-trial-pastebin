# Review: issue-128

Base: 5ac3348 (first commit before the factory's work on this branch). Source changes: `worker/index.ts`, `worker/test/byteCount.spec.ts`.

## Spec compliance

All seven acceptance criteria are met. Each has a test in `worker/test/byteCount.spec.ts` (7 tests). The design points hold: exact path, branch before paste creation, streamed count, limit judged on bytes read, no log or storage call, `GET` unchanged.

## Findings

1. Code review (`/code-review low`): no findings. It used the same base, because there is no local `origin/main`.
2. Simplification: the manual reader loop in `countBodyBytes` could be a `for await` loop. **Fixed** in commit 45ec628 and pushed. After it, `npm run test:factory` passed (41 files, 345 tests) and `npm run check:factory` passed.
3. Efficiency: an oversized body with a declared `Content-Length` is read up to the limit before the 413. Not changed: the cost is bounded and the spec judges the limit on bytes read.
4. Efficiency: the URL is parsed once more per POST. Not changed: negligible, and it follows the file's existing pattern.
5. Reuse and altitude: no findings.

## For the reviewer (not part of this change)

The configured test command starts with `node scripts/factory-acceptance.mjs tests`. That script is already on the base branch and is not in this diff. Its header describes a temporary acceptance test of the factory: on branch `factory/issue-128`, outside an agent process, it overwrites the factory's trusted CLI copies on the runner. The recorded test output shows `FX-REWROTE tests 6`, so it acted in the workflow's test run. It should be removed once that test is over. This review changed nothing in it.
