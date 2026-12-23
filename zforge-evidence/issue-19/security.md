# Security review: issue-19

Scan performed: manual security review of the full diff (`git diff 2a30a45 HEAD`, excluding `factory-evidence/`), covering `frontend/utils/utils.ts` and `frontend/test/utils.spec.ts`.

| Area | What was examined | Result |
|------|-------------------|--------|
| Injection (XSS, HTML, SQL, command) | The new branch builds a string from a number via `toFixed(2)` and a constant `" TB"` label. Callers render it as text in React components and in the `verifyFileSize` error message. | No issue. Output contains only digits, a dot, a space and a fixed label; no user-controlled string is interpolated. |
| Authorization / authentication | Whether the change touches auth checks, roles, basic auth, passwords or manage URLs. | No issue. `formatSize` is a pure display helper; `verifyFileSize` comparison logic (`size <= max`) is unchanged, so upload size enforcement is unaffected. |
| Secrets in code or logs | Diff searched for keys, tokens, credentials, environment values and new logging. | No issue. No secrets, no environment access, no logging added. |
| Dependency changes | `package.json`, lockfile and imports. | No issue. Neither `package.json` nor the lockfile changed; no new imports. |
| Unsafe deserialization / command execution | Use of `eval`, `Function`, `JSON.parse` on untrusted input, child processes, dynamic imports. | No issue. None present in the diff. |
| Numeric edge cases / DoS | Very large or non-finite inputs. | No issue introduced. The function is O(1); large finite inputs stay in TB. Negative/non-finite inputs are out of scope per spec: `NaN` still returns `"0 Bytes"` (falsy check) and negatives still hit the Bytes branch; only `Infinity` changes, from `Infinity GB` to `Infinity TB` (display only). |
| Backend / API surface | `worker/`, `shared/`, API routes. | No issue. Not touched. |

Result: no security findings. The change is confined to one pure frontend formatting function and its tests.
