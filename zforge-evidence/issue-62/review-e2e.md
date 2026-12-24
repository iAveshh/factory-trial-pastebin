# End to end

1. GET /ping returns 200, body `pong`: pass (review http GET /ping).
2. Content-Type `text/plain;charset=UTF-8` and Cache-Control `no-store`: pass.
3. GET /ping?x=1 same response: pass.
4. Route directly after /version in worker/index.ts: pass (lines 68 and 74, nothing between).
5. /health and /version unchanged: pass (GET each, same JSON as before).
6. New test covers endpoint: pass (worker/test/ping.spec.ts, read in the diff).
