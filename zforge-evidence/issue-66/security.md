# Security review: issue-66

Scan performed on the full diff (one frontend component line and one test).

- Injection / XSS: the rendered value is the build-time constant `VERSION`, written as a React text child, so it is escaped. No user input, no `dangerouslySetInnerHTML`. Result: no issue.
- Authorization and authentication: no route, handler or middleware change. Result: no issue. `GET /version` already exposes the same value publicly.
- Secrets in code or logs: only the public version string is added. Result: no issue.
- Dependency changes: none (no package.json or lockfile change). Result: no issue.
- Unsafe deserialization or command execution: none introduced. Result: no issue.
- Information disclosure: the version is already public via `GET /version`; showing it in the footer adds no new exposure.

Result: no findings.
