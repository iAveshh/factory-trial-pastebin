# E2E review

Exercised against the running app with `review http`:

1. AC1 pass: POST {"text":"hello big world"} -> 200 {"words":3}.
2. AC2 pass: mixed whitespace text -> 200 {"words":3}.
3. AC3 pass: blank text -> 200 {"words":0}.
4. AC4 pass: invalid JSON -> 400 naming "text".
5. AC5 pass: {"text":5} and [] -> 400 naming "text".
6. AC6 pass (code and trusted test): not sent live; 413 and boundary covered in wordCount.spec.ts, which passed.
7. AC7 pass: trusted test run exit 0.
8. AC8 pass: GET /ping -> 200 pong.

No screenshots (no UI change).
