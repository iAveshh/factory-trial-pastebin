# E2E (api)

1. GET /ping -> 200, body `pong`: pass
2. Content-Type `text/plain;charset=UTF-8` and Cache-Control `no-store` on GET /ping: pass
3. GET /ping?x=1 same response: pass
4. Route placement directly after /version: pass (checked in diff, worker/index.ts)
5. /health and /version unchanged (`{"status":"ok","version":"1.0.0"}`, `{"version":"1.0.0"}`): pass
6. New test worker/test/ping.spec.ts covers the endpoint: pass (checked in diff)
