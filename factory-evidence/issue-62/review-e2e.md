# End to end (api)

1. `GET /ping` returns 200, body `pong`: pass.
2. Headers `content-type: text/plain;charset=UTF-8`, `cache-control: no-store`: pass.
3. `GET /ping?x=1` returns the same response: pass.
4. Route sits directly after `/version` in `worker/index.ts`: pass (checked in the diff).
5. `/health` returns `{"status":"ok","version":"1.0.0"}` and `/version` returns `{"version":"1.0.0"}`, both 200 and unchanged: pass.
6. New test `worker/test/ping.spec.ts` covers the endpoint: pass (checked in the diff).
