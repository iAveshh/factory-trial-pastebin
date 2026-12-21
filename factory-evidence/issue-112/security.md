# Security review

Scan performed on the diff of worker/handlers/handleWrite.ts, worker/storage/storage.ts and worker/test/uploaderIp.spec.ts.

- Injection: the header value is only stored as a JSON string in KV metadata and never used in a query, command or markup. No issue.
- Authorization and authentication: no endpoint or auth check changed. No admin read path added. No issue.
- Data exposure: `metaResponseFromMetadata` and `MetaResponse` are unchanged; a test checks the body and headers of every response type for the address. No issue.
- Secrets in code or logs: none added; the address is not logged.
- Dependencies: no change to package files.
- Unsafe deserialization or command execution: none.
- Input size: the header is trimmed and values over 64 characters are dropped, which keeps metadata under the 1024-byte KV limit.
- Spoofing: `CF-Connecting-IP` is set by the Cloudflare edge; without it a client could forge the value. Documented in the spec as accepted.
- Privacy (flagged for a person): the raw IP is personal data kept for the paste's lifetime. Retention, hashing and the terms/privacy text are open product and legal decisions.

Result: no vulnerabilities found.
