# E2E (api)

1. GET /version -> 200, `{"version":"1.0.0"}`: pass
2. Content-Type application/json, Cache-Control no-store: pass
3. Body equals the VERSION constant (single definition in shared/constants.ts): pass (code read)
4. Semver test present with negative samples: pass (code read)
5. GET /version?x=1 -> same response: pass; /version/ -> 404 paste lookup, not special-cased: pass
6. DELETE /version -> 404, matching the baseline in the test: pass
7. Tests exist for the endpoint: pass (code read; not run)
