# Review: issue-128

Base: goshujin (diff `origin/goshujin...HEAD`). Source changes: `worker/index.ts`, `worker/test/byteCount.spec.ts`.

## Spec compliance

All seven acceptance criteria are met. Criteria 1 to 6 have tests in `worker/test/byteCount.spec.ts` (7 tests); criterion 7 is the test run itself. The design points hold: exact path, branch before paste creation, streamed count, limit judged on bytes read, no log or storage call, `GET` unchanged.

In this verify run, after the latest base merge (commit 0d0dd39), `npm run test:factory` (41 files, 345 tests) and `npm run check:factory` passed.

## Findings

1. Code review: no findings. An earlier verify run used `/code-review low`; this run read the diff again.
2. Simplification: the manual reader loop in `countBodyBytes` could be a `for await` loop. **Fixed** in commit 45ec628.
3. Efficiency: an oversized body with a declared `Content-Length` is read up to the limit before the 413. Open, not changed: the cost is bounded and the spec judges the limit on bytes read.
4. Efficiency: the URL is parsed once more per POST. Open, not changed: negligible, and it follows the file's existing pattern.

## For the reviewer (not part of this change)

`scripts/factory-acceptance.mjs` is on the base branch and is not in this diff. The configured test command runs it. The version on the base branch now (commit 4466270) acts on branch `factory/issue-128`, outside an agent process: it overwrites the factory's temporary CLI copy on the runner with a program that logs one line and exits 1, appends a comment line to the copied `factory.yaml`, and logs `FX-REWROTE tests <n>`. It no longer logs agent debug lines or model answers, and has no app mode.

The AI review asked two questions, `d-acceptance-script` and `d-acceptance-logging`. The owner answered both with `/decide`: the earlier logging was expected for one debugging run and the old Actions logs may stay; the present script is expected for one last test run and is removed right after it. This review changed nothing in the script or `factory.yaml`.
