# E2E (api)

1. GET /limits returns 200 JSON, numeric values: pass (7776000, 268435456)
2. Whole numbers > 0: pass
3. Exactly two keys, no strings: pass
4. Values follow settings: pass (unit test with modified env; live values match 90d / 256M)
5. Content-Type application/json, Cache-Control no-store: pass
6. GET /limits?x=1 returns limits: pass; GET /limits/ 404 not special-cased: pass; DELETE /limits 404 unchanged: pass
7. Tests: new worker/test/limits.spec.ts present, follows version.spec.ts: pass (by review)
