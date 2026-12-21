# E2E review

- AC1: POST {"text":"hello"} -> 200 {"length":5}, no-store JSON. Pass.
- AC2: POST "not json" -> 400 naming "text". Pass.
- AC3: POST {"text":5} -> 400 naming "text". Pass.
- AC4: not sent live (large body); verified by code and test. Pass (code and test).
- AC5: POST {"text":""} -> 200 {"length":0}. Pass.
- AC6: GET /limits -> 200 unchanged. Pass.
- AC7: POST {"text":null} -> 400 naming "text". Pass.
- AC8: tests exist in worker/test/textLength.spec.ts. Pass.
