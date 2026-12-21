# E2E

- AC1: pass. POST /api/text-length {"text":"hello"} -> 200 {"length":5}, no-store.
- AC3, AC7: pass. POST {"text":5} -> 400 naming "text".
- AC6: pass. GET /limits -> 200 unchanged.
- AC2, AC4, AC5, AC8: checked by code and tests, not sent live.
