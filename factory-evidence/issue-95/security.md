# Security review

Scan performed on the diff (documentation only, `doc/api.md`).

- Injection: no code or templates changed; the new text has no placeholders that are interpolated from user input. Result: none.
- Authorization and authentication: no behaviour change; the doc claims nothing about auth for `/ping`. Result: none.
- Secrets in code or logs: no secrets, tokens or environment values in the diff. Result: none.
- Dependency changes: none (no manifest or lockfile changed). Result: none.
- Unsafe deserialization or command execution: none introduced. Result: none.
