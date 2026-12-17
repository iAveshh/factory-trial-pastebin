# End to end (api)

Created paste W4A6 via POST / (multipart).

1. GET /W4A6 returns `x-paste-expires: 2026-12-24T12:16:42.000Z`, equal to `expireAt` from GET /m/W4A6: pass.
2. HEAD /W4A6 returns the same header value: pass.
3. GET /nonexist1 returns 404 with no X-Paste-Expires: pass.
4. `access-control-expose-headers: Content-Disposition, X-Paste-Expires` on GET: pass.
5. Existing headers (content-disposition, last-modified, CSP) are present and unchanged: pass.
