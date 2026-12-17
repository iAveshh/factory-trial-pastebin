# Security review: issue-42

Scan performed on the diff (worker/handlers/handleWrite.ts, worker/storage/storage.ts and tests).

- Injection: the header value is stored as a JSON field in KV metadata. It is not used in queries, commands or HTML. Result: no issue.
- Header and metadata size: the value is truncated to 64 characters before storage, which bounds the metadata size (KV metadata limit is 1 KB). Result: no issue.
- Authorization and authentication: no change to password checks or roles. PUT cannot alter the stored IP, even with its own header. Result: no issue.
- Information disclosure: `metaResponseFromMetadata` is unchanged, so the IP is not in API responses; a test checks the POST and PUT bodies. Result: no issue.
- Spoofing: `CF-Connecting-IP` is trusted only behind Cloudflare, the project's deployment model; a code comment notes this. Result: accepted and documented.
- Secrets in code or logs: none added; the IP is not logged. Result: no issue.
- Dependency changes: none. Result: no issue.
- Unsafe deserialization or command execution: none introduced. Result: no issue.
- Privacy: an IP address is personal data; deployers may need to mention it in their privacy notice. Hashing and retention are open questions in the spec. Result: risk noted in pr.md.
