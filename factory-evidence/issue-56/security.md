# Security review

Scan performed on the diff (worker/index.ts, worker/test/limits.spec.ts).

- Injection: no user input is used; the path is compared to a constant and the query string is ignored. Result: none.
- Authorization and authentication: endpoint is read-only and public like /health and /version; it exposes only limits already disclosed in errors and docs. Result: acceptable.
- Secrets in code or logs: only MAX_EXPIRATION and R2_MAX_ALLOWED are read; no secrets, no logging. Result: none.
- Dependency changes: none. Result: none.
- Unsafe deserialization or command execution: none; the response is built with JSON.stringify from numbers. Result: none.
- Availability: invalid settings would throw a 500, the same misconfiguration already breaks uploads. Result: acceptable.
