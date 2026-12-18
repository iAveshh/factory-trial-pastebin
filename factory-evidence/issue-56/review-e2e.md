# E2E (api)

1. GET /limits returns 200 JSON with numeric maxExpirationSeconds (7776000) and maxPasteBytes (268435456): pass
2. Both whole numbers > 0: pass
3. Exactly the two keys, no strings: pass
4. Values equal parser output (90d, 256M); env-follow covered by unit test: pass
5. Content-Type application/json, Cache-Control no-store: pass
6. GET /limits?x=1 returns limits: pass; GET /limits/ 404 (not special-cased): pass; DELETE /limits 404 (baseline per tests): pass
7. Tests present in worker/test/limits.spec.ts: pass (read, not run)
