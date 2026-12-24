# Security review

Scan performed on the diff (worker/index.ts, worker/test/limits.spec.ts), including fix commit bd983f1.

- Injection: no user input is used; the path is compared to a constant and the query string is ignored. Result: none.
- Authorization and authentication: endpoint is read-only and public like /health and /version; it exposes only limits already disclosed in errors and docs. Result: acceptable.
- Secrets in code or logs: only MAX_EXPIRATION and R2_MAX_ALLOWED are read; no secrets, no logging. The 500 error message is a fixed string and does not echo the setting values. Result: none.
- Dependency changes: none. Result: none.
- Unsafe deserialization or command execution: none; the response is built with JSON.stringify from numbers. Result: none.
- Availability: unparseable settings now give an explicit 500 with a fixed message instead of a body containing null; the same misconfiguration already breaks uploads. Result: acceptable.
