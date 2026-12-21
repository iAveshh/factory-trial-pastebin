# E2E review (api)

- AC1: pass. POST {"text":"hello"} -> 200 {"length":5}.
- AC2: pass. Non-JSON body -> 400 naming "text".
- AC3: pass. {"text":5} -> 400.
- AC4: pass (by test). 10k-char bodies not sent live; the trusted test run covers 10001 -> 413 and 10000 -> 200.
- AC5: pass. {"text":""} -> 200 {"length":0}.
- AC6: pass. /ping, /limits, /health, /version 200; POST /other-path reaches the paste handler.
- AC7: pass. {"text":null} and {"text":["a"]} -> 400.
- AC8: pass. Tests in worker/test/textLength.spec.ts passed.
