# Security review

Scan performed on the diff (shared/constants.ts, worker/index.ts, worker/test/version.spec.ts).

- Injection: none. The response body is built with JSON.stringify of a constant, and no user input reaches it. Result: clean.
- Authorization and authentication: the endpoint is public and read-only, like /health, and exposes only a version string. Result: acceptable, no new privileged action.
- Secrets in code or logs: none added. Result: clean.
- Dependency changes: none (no package or lockfile edits). Result: clean.
- Unsafe deserialization or command execution: none. Result: clean.
- Information disclosure: the version number is disclosed by design per the ticket. Low risk.
- Route shadowing: a paste named `version` is shadowed for GET, as `health` already is. This is documented in the spec.
