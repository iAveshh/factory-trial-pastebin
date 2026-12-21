# E2E

- Create paste (POST / --form c=hello) -> 200, url /hsRS: pass
- AC4: GET /nonexistent-paste-xyz -> 404: pass
- AC1/AC3: GET /hsRS with CF-Connecting-IP -> 200, normal body: pass (KV contents are checked by the tests, not reachable here)
- AC6: GET /m/hsRS with the header -> 200, no IP in body or headers; GET /hsRS headers have no IP: pass

AC2, 5, 7, 8 and 9 are checked through the passing vitest tests; the KV metadata is not reachable through the app.
