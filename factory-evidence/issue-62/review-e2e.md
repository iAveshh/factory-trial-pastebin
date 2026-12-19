# E2E (api)

1. GET /ping -> 200, body `pong`: pass
2. Content-Type `text/plain;charset=UTF-8`, Cache-Control `no-store`: pass
3. GET /ping?x=1 same response: pass
4. Route directly after /version in worker/index.ts: pass (diff review)
5. /health and /version unchanged (200, same JSON): pass
6. New test worker/test/ping.spec.ts covers the endpoint: pass (diff review)
