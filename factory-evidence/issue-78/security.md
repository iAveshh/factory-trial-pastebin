# Security review: issue-78

Scan performed on the diff: two new test files, `package.json` and `pnpm-lock.yaml`.

- Injection: queries are the constant `select 1 as one`; the Pub/Sub URL is built from environment values set by the factory, not user input. No issue.
- Authorization and authentication: no production code changed; tests read connection settings from the environment only. No issue.
- Secrets in code or logs: no hard-coded URL or password. Tests log variable names only, never values. No issue.
- Dependency changes: dev-only `pg`, `@types/pg`, `@testcontainers/postgresql`, pinned by the lockfile; they add supply-chain surface in dev and CI only. Accepted; no production dependency changed.
- Unsafe deserialization or command execution: the only parse is `response.json()` of the emulator reply, typed and only read. The testcontainers test starts a Docker container from a digest-pinned image. No issue.

Result: no findings.
