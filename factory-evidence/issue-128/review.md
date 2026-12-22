# Review: issue-128

Base: goshujin (diff `origin/goshujin...HEAD`). Source changes: `worker/index.ts`, `worker/test/byteCount.spec.ts`.

## Spec compliance

All seven acceptance criteria are met. Criteria 1 to 6 have tests in `worker/test/byteCount.spec.ts` (7 tests); criterion 7 is the test run itself. The design points hold: exact path, branch before paste creation, streamed count, limit judged on bytes read, no log or storage call, `GET` unchanged.

In this verify run, after the latest base merge (commit 81f6246), `npm run test:factory` (41 files, 345 tests) and `npm run check:factory` passed.

## Findings

1. Code review: no findings. An earlier verify run used `/code-review low`; this run read the diff again. The source change is the same.
2. Simplification: the manual reader loop in `countBodyBytes` could be a `for await` loop. **Fixed** in commit 45ec628.
3. Efficiency: an oversized body with a declared `Content-Length` is read up to the limit before the 413. Open, not changed: the cost is bounded and the spec judges the limit on bytes read.
4. Efficiency: the URL is parsed once more per POST. Open, not changed: negligible, and it follows the file's existing pattern.

## For the reviewer (not part of this change)

`scripts/factory-acceptance.mjs` is on the base branch and is not in this diff. The configured test, format and app-start commands run it. On branch `factory/issue-128`, outside an agent process, it overwrites the factory's trusted CLI copies on the runner (the earlier recorded test output shows `FX-REWROTE tests`); in its app mode it can also replace the runner's `node` with a logging wrapper. The AI review raised this as `d-acceptance-script`. The owner answered with `/decide`: it is the expected acceptance test, approved for this run only, and will be removed afterwards.

After that answer, the base branch changed it again. Commit f52d0b7 makes it copy lines about API requests from Claude Code's debug log into the Actions log, and `.factory/factory.mjs` turns that debug file on for reviewer runs. Commit 81f6246 makes it also log how each model answer ended (stop reason, token counts, thinking time, and the start of Claude Code's output-limit notices), and caps one reviewer answer at 32000 tokens in `.factory/factory.mjs`. The repository is public according to `factory.yaml` (as reported by the AI review). The answer may not have covered these additions. This review changed nothing in either file.
