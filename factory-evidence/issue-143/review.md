# Review: issue-143, POST /api/checksum

Scope: `git diff origin/goshujin...HEAD` outside the evidence folder: `worker/handlers/handleChecksum.ts`, `worker/index.ts`, `worker/test/checksum.spec.ts` (commit c6dd4a8). Reviewed again after `goshujin` was merged into the branch (039bdc3). Since c6dd4a8 the only change outside the evidence folder is the agent model in `factory.yaml`, which came from `goshujin` and is not part of this change.

Tests: `npm run test:factory` (41 files, 346 tests) and `npm run check:factory` (eslint and tsc) passed when run again on the merged branch.

## Spec compliance

All tests named here are in `worker/test/checksum.spec.ts`.

| Criterion | Evidence | Met |
| --- | --- | --- |
| 1. `abc` | "answers 200 with the SHA-256 of the body as no-store JSON" checks the exact body and headers | yes |
| 2. Empty body | "hashes zero bytes for an empty or absent body" | yes |
| 3. 1048577 bytes gives 413 | "refuses a body of 1048577 bytes with 413" | yes |
| 4. 1048576 bytes gives 200 | "accepts a body of exactly 1048576 bytes", with a varying pattern so chunk order matters | yes |
| 5. `GET` gives 404 | "GET /api/checksum answers 404 without a checksum" | yes |
| 6. Streamed, no `Content-Length` | "stops reading a streamed body without Content-Length at the limit" also shows that reading stops early | yes |
| 7. Not valid UTF-8 | "hashes bytes that are not valid UTF-8 as they are" | yes |
| 8. Tests pass | the run above | yes |

The diff matches the approved plan. No unrelated change, dead code, new dependency or configuration change was found in the change.

## Findings

No blocking finding. No code was changed in this stage. Three points are left open for the human reviewer:

1. **Note, open.** A multipart `POST` to exactly `/api/checksum` used to create a paste, because the generic upload branch accepts any path outside `/mpu/`. It now returns a checksum. This follows from the approved routing; the documented upload path is `/`.
2. **Note, open.** An accepted body is briefly held twice (the chunks and the joined copy), so about 2 MiB at the limit. This is bounded and needs no change.
3. **Note, open.** A client that aborts mid-body reaches the existing generic handler, which logs the error stack without the body. The spec lists this as an assumption. No test covers it.
