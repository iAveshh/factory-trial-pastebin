# Security review

Scan performed on the full diff.

- Injection: the header value comes from `Date.toISOString()` on a numeric stored timestamp. No user input reaches it, so header injection is not possible. Result: none found.
- Authorization and authentication: the header is only on responses for pastes the caller can already read. The same data is public through `/m/<name>`. No access control change. Result: none found.
- Secrets in code or logs: none added. Result: none found.
- Dependency changes: none. Result: none found.
- Unsafe deserialization or command execution: none introduced. Result: none found.
- CORS: only exposes one more response header name. Allowed origins are unchanged. Result: acceptable.
