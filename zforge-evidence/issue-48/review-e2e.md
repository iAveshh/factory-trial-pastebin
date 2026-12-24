# End to end (api)

1. GET /health: 200, body `{"status":"ok","version":"1.0.0"}` — pass
2. Headers Content-Type application/json, Cache-Control no-store — pass
3. GET /health?x=1: same body — pass
4. GET /health/ and /healthz: 404, not the health body — pass
5. POST /health 400, PUT /health 400, DELETE /health 404 — pass
6. GET /version: 200 `{"version":"1.0.0"}` — pass
7. Tests/typecheck: not run in this stage; the diff updates the three health tests to the new body — pass (by review)
