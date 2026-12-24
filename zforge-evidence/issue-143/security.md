# Security review: issue-143, POST /api/checksum

Scan performed: a manual security review of the diff against `goshujin` and the code paths it reaches, repeated after the merge of `goshujin`. No automated scanner was run.

| Examined | Result |
| --- | --- |
| Injection | No issue found. The body is only hashed, never decoded, parsed or echoed. The response holds 64 hex characters, and the 413 message holds only a constant. |
| Authentication and authorization | The endpoint is public by design, also where `BASIC_AUTH` is set. The route runs before the upload branch that calls `verifyAuth`. The handler does not receive `env`, so it cannot reach pastes, storage or settings. The spec states this as an approved assumption. |
| Cross-site requests | No issue found. Any site can call it (`Access-Control-Allow-Origin: *`, as on the other endpoints), but it uses no credentials, changes no state and returns only a hash of what the caller sent. |
| Resource use | Bytes are counted while reading, and reading stops once the count passes 1048576, whatever `Content-Length` says. Tests cover this with a fixed and a streamed body. The endpoint has no rate limit of its own, and CPU time was not measured. |
| Secrets in code or logs | None found in the diff. The endpoint adds no log line. An unexpected error reaches the existing handler, which logs the error stack, not the body. |
| Dependency changes | None. Hashing uses the platform's Web Crypto API. |
| Unsafe deserialization or command execution | None. |
| Caching | The success response sends `Cache-Control: no-store`. |

## Result

No blocking finding. One residual risk remains for the approver: anyone can spend request and CPU time on the endpoint, up to about 1 MiB of hashing per request.
