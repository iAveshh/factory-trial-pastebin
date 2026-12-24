# Security review

Scan performed on the diff (`worker/pages/auth.ts`, `worker/test/basicAuth.spec.ts`).

- Authentication: the credential check is unchanged (username lookup plus bcrypt `compareSync`). Failure still yields 401. Result: no weakening.
- Authorization: [REDACTED], so a failed check cannot fall through to the handler. Result: OK.
- Caching: 401 responses now carry `Cache-Control: no-store`, which prevents a shared proxy from storing them. This is the fix's purpose.
- Injection: no user input is put into the response body or headers; both are fixed strings. Result: none.
- Secrets in code or logs: none added. Test passwords are fixtures already in the test file. Result: none.
- Dependencies: no change to package files. Result: none.
- Unsafe deserialization or command execution: none introduced. Result: none.
- Information disclosure: the 401 body is the same as before; no new detail leaks.
- Residual: the WebSocket 401 loses the CORS header, which has no security impact.
