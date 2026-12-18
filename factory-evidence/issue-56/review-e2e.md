# E2E (api)

1. GET /limits returns 200, JSON with numeric maxExpirationSeconds (7776000) and maxPasteBytes (268435456): pass
2. Both whole numbers > 0: pass
3. Exactly the two keys, no string values: pass
4. Values equal parsed settings (90d, 256M); env-override covered by unit test: pass
5. Content-Type application/json and Cache-Control no-store: pass
6. GET /limits?x=1 returns limits: pass; GET /limits/ 404 (not special-cased): pass; DELETE /limits 404 (baseline): pass
7. New test file worker/test/limits.spec.ts covers the endpoint: pass (code read)
