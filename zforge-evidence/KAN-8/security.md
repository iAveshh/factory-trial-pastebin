# Security review KAN-8

Scan performed on the KAN-8 diff (frontend/pages, worker/pages/display.ts, tests).

- Injection/XSS: the expiry is rendered as a React text node, and the value is reduced to a YYYY-MM-DD slice of an ISO string after Date validation. No dangerouslySetInnerHTML. Result: none.
- Authorization/authentication: no change to access paths. The expiry was already in the SSR metadata. Result: none.
- Secrets in code or logs: none added. Result: none.
- Dependencies: no package or lockfile changes. Result: none.
- Unsafe deserialization/command execution: none added. Result: none.
