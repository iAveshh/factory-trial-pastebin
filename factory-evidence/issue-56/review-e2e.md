# End to end (api)

1. GET /limits returns 200 JSON with numeric maxExpirationSeconds (7776000) and maxPasteBytes (268435456): pass
2. Both whole numbers > 0: pass
3. Exactly the two keys, no strings: pass
4. Values follow settings (90d = 7776000 s, 256M = 268435456 B); modified-env case covered by unit test: pass
5. Content-Type application/json, Cache-Control no-store: pass
6. GET /limits?x=1 returns limits: pass; GET /limits/ returns 404 (not special-cased): pass; DELETE /limits returns 404, as in the test baseline: pass
7. New test file limits.spec.ts present: pass (reviewed in diff)
