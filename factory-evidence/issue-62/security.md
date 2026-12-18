# Security review

Scan performed on the diff (worker/index.ts and worker/test/ping.spec.ts).

- Injection: no user input is used in the response; the body is a constant string. Only the URL pathname is compared. Result: none.
- Authorization and authentication: the route is a public read-only liveness endpoint, like /health and /version. It exposes no data. It sits in handleNormalRequest, so any existing gating before it is unchanged. Result: no issue.
- Secrets in code or logs: none added, nothing logged. Result: none.
- Dependency changes: none (no package or lockfile changes). Result: none.
- Unsafe deserialization or command execution: none. Result: none.
- Caching: `Cache-Control: no-store` is set. Result: fine.
- Availability: the route touches no storage. Result: no issue.
