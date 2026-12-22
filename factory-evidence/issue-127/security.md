# Security review: issue-127

Scan performed: a manual review of the diff against goshujin after the merge (worker/handlers/handleWordCount.ts, worker/index.ts, worker/test/wordCount.spec.ts). No automated scanner was run.

## Examined

- Injection: none found. The body is only counted byte by byte. The response holds a number, and the 413 message holds a constant.
- Access control: the endpoint is open to anyone without sign-in, including on sites where uploads are protected, and any origin may call it (CORS). The spec states and accepts this. It reads and writes no stored data.
- Routing: only a POST to the exact path is taken from the upload handler. Other methods and paths behave as before.
- Resource use: the bytes actually read are limited to 1048576, whatever Content-Length says, and reading stops once the limit is passed. There is no rate limit on this endpoint. CPU time for a 1 MiB body on the deployed platform was not measured.
- Secrets in code or logs: none. The new code has no log calls. The existing catch-all logs the stack of an unexpected error, not the request body.
- Dependency changes: none.
- Unsafe deserialization or command execution: none. The body is not decoded or parsed.

## Result

No blocking finding.
