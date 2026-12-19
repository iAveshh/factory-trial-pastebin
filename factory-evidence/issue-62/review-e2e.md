# End to end (api)

1. GET /ping returns 200, body `pong`: pass
2. Content-Type `text/plain;charset=UTF-8` and Cache-Control `no-store`: pass
3. GET /ping?x=1 same response: pass
4. Route directly after /version in worker/index.ts: pass (checked in diff)
5. /health (`{"status":"ok","version":"1.0.0"}`) and /version (`{"version":"1.0.0"}`) unchanged: pass
6. New test worker/test/ping.spec.ts covers the endpoint: pass (checked in diff)
