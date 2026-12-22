# Security review

Scan performed on the diff against `goshujin` (handler, route branch, shared header constant, tests).

- Injection: the body is only counted as bytes; it is never decoded, parsed, executed or placed in a response. Result: none found.
- Authorization and authentication: the route is open like the other paste routes, as the spec states. It reads nothing private and stores nothing. Result: no new exposure.
- Resource abuse: the body is capped at 1048576 bytes. A declared Content-Length over the cap is refused at once, and the stream is counted and cancelled at the cap, so an oversized or chunked body is not buffered in full. Result: bounded.
- Secrets in code or logs: no secrets, no `console` calls (tested). Result: none found.
- Dependency changes: none (no package or lockfile changes). Result: none.
- Unsafe deserialization or command execution: none; the response is `JSON.stringify` of a number. Result: none.
- Storage: no R2 or other binding is used (tested). Result: none.
- Route reservation: `/api/line-count` is no longer usable as a paste name; accepted in the spec.

Conclusion: no security findings.
