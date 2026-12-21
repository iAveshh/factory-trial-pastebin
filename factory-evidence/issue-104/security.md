# Security review issue-104

Scan performed on the diff (handler, route, tests).

- Injection: the input is only parsed as JSON and sliced. It is never put into a query, a shell command or HTML. The response is JSON built with `JSON.stringify`. Result: no issue.
- Authorization and authentication: the route is open like the other worker routes, as the spec states. It reads and writes no stored data. Result: no issue.
- Secrets in code or logs: none added; nothing is logged. Result: no issue.
- Dependency changes: none (no package or lockfile changes). Result: no issue.
- Unsafe deserialization or command execution: `request.json()` is the only parse and its result is type-checked. There is no eval and no process execution. Result: no issue.
- Resource use: text is capped at 10,000 code points (413 above that). `Array.from` runs on the text before the cap check, so work is bounded by the request body size. The platform limits that size. Result: low risk, accepted.
- Behaviour change: `POST /api/truncate` no longer creates a paste. This is documented in the spec. Result: accepted.
