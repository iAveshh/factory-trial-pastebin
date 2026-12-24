# End to end (api)

1. GET /version -> 200, body {"version":"1.0.0"}: pass
2. Headers Content-Type: application/json, Cache-Control: no-store: pass
3. Body equals VERSION constant (diff shows single definition in shared/constants.ts): pass
4. VERSION semver and negative samples: asserted in version.spec.ts (code review): pass
5. GET /version?x=1 -> 200 same body: pass; GET /version/ -> 404 (not special-cased): pass
6. DELETE /version -> 404, HEAD /version -> 404, matching the baselines in the test: pass
7. Tests cover the endpoint: pass (code review)
