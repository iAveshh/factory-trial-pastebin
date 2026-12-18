# End to end (api)

1. GET /version returns 200 and `{"version":"1.0.0"}`: pass.
2. Content-Type application/json and Cache-Control no-store: pass.
3. Body value equals the VERSION constant (single definition in shared/constants.ts, seen in the diff): pass.
4. VERSION matches the semver pattern, and the test checks negative samples: pass (code review of version.spec.ts).
5. GET /version?x=1 returns the same response: pass. GET /version/ is not special-cased (404): pass.
6. Non-GET methods keep their status codes: DELETE 404 and HEAD 404 match the test baseline: pass.
7. New tests cover the endpoint: pass (code review).
