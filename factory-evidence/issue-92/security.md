# Security review

Scan performed on the diff (worker handler, route, tests).

- Injection: input is parsed with JSON.parse and only its length is used; nothing is echoed back, stored or executed. Result: none.
- Authorization and authentication: public route with no auth, like the other worker routes; reads and writes no data. Result: acceptable, as in the spec.
- Secrets in code or logs: none added; nothing logged. Result: none.
- Dependency changes: none. Result: none.
- Unsafe deserialization or command execution: only JSON.parse of the body, with errors caught and mapped to 400; no eval or process calls. Result: none.
- Resource use: body is read whole before the 413 check, so memory is bounded only by the platform request limit. Accepted in the spec.
- Route clash: POST to /api/text-length no longer creates a paste of that name. Accepted in the spec.
