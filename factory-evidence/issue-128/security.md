# Security review: issue-128

Scan performed, by hand: the `/security-review` skill was denied by the permission mode of an earlier verify run. Examined the source diff against goshujin (`worker/index.ts`, `worker/test/byteCount.spec.ts`), the request wrapper in `worker/index.ts`, and, in an earlier verify run, the POST checks in `worker/handlers/handleWrite.ts`.

| Item | Result |
| --- | --- |
| Injection | None found. The body is only measured, never decoded, evaluated, stored or echoed. The response holds one number. |
| Authentication and authorization | The endpoint needs no sign-in, including on private deployments: it returns before the `verifyAuth` and cross-site checks of `handlePostOrPut`. This is what the spec states. It reads and writes no data and returns only the length of the caller's own body. Other routes are unchanged, because only the exact method and path are taken. |
| Cross-site requests | Any site can call it (`Access-Control-Allow-Origin: *`). It changes no state and reveals nothing about the user. |
| Resource use | Chunks are not kept. Reading stops and the stream is cancelled once the total passes 1048576 bytes, with or without `Content-Length`. There is no rate limit, as the spec states. |
| Secrets in code or logs | None in the diff. The endpoint writes no log lines. The existing handler for unexpected errors logs the error stack, not the body. |
| Dependency changes | None. No manifest or lockfile change. |
| Unsafe deserialization or command execution | None in the diff. |

Outside the diff: `scripts/factory-acceptance.mjs`, run by the configured commands, is on the base branch and tampers with the factory's trusted CLI copies on the runner. The owner answered the AI review's question about it: an expected acceptance test for this run only, to be removed afterwards. Later base commits (f52d0b7, 81f6246) make it also copy debug log lines and details of the model's answers into the Actions log; see `review.md`. It is not part of this change.
