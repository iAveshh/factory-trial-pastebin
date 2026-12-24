# Security review KAN-12

Scan performed on the diff against the base branch.

- Injection / XSS: the footer renders the constant `VERSION` as a React text node, which is escaped. No user input. Result: no issue.
- Authorization and authentication: no change. Result: no issue.
- Secrets in code or logs: none added. Result: no issue.
- Dependency changes: none (no package.json or lockfile edits). The test only imports package.json for its version field. Result: no issue.
- Unsafe deserialization or command execution: none. Result: no issue.
