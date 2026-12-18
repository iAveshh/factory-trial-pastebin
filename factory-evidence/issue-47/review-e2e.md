# E2E (api)

1. GET /version -> 200, body {"version":"1.0.0"}: pass
2. Content-Type application/json, Cache-Control no-store: pass
3. Body equals VERSION constant (only defined in shared/constants.ts): pass (diff review)
4. VERSION semver test with negative samples present in version.spec.ts: pass (code review)
5. GET /version?x=1 -> same 200 response: pass; /version/ -> 404 paste lookup, not special-cased: pass
6. DELETE /version -> 404 (pre-change code per test baseline): pass
7. New test covers the endpoint: pass (code review)
