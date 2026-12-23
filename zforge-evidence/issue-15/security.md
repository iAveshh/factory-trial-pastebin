# Security review: issue-15 (PR 16), tier medium

Scan performed: manual review of the branch diff `8fc66dc...HEAD` (two files: `frontend/utils/utils.ts`, `frontend/test/utils.spec.ts`). The `/security-review` command was not invoked in this stage.

Items examined:

- Injection: `formatSize` returns a string built from a numeric input with a template literal (`${size} Bytes`), and the new branches return fixed string literals. No HTML, SQL, shell or command construction. The output is rendered by existing callers as before; this change adds no new rendering path. Result: no issue.
- Authorization and authentication: no change to auth, routes, middleware or the worker. Result: not affected.
- Secrets in code or logs: the diff adds no secrets, tokens, environment values or logging. The test uses only literal numbers. Result: no issue.
- Dependency changes: none. No `package.json` or lockfile change in the diff. Result: not affected.
- Unsafe deserialization or command execution: none. The change is a pure function. Result: not affected.
- Input handling: the function accepts a number. Non-number inputs (`NaN`, `undefined`) now display as `0 Bytes` instead of `0`. The spec states callers pass numbers from `File.size` and length fields. No security impact.
- Scope: no changes to `worker/`, `shared/`, `.github/workflows/**`, `.claude/**`, `.factory/**` or `factory.yaml`.

Result: no security findings for this change.
