# Security review

Scan performed on the diff (frontend/utils/utils.ts, frontend/test/utils.spec.ts).

- Injection: the function only formats a number into a string with no HTML, SQL or shell sink. Result: none.
- Authorization and authentication: no changes. Result: none.
- Secrets in code or logs: none added. Result: none.
- Dependency changes: no package or lockfile changes. Result: none.
- Unsafe deserialization or command execution: none present. Result: none.
- Input handling: the output is derived from a numeric size. The change does not widen what the function accepts. Result: no issue.

Conclusion: no security findings.
