# E2E review (api)

- AC1: pass. 200 {"text":"hello"}
- AC2: pass. 400 body must be JSON
- AC3: pass. 400 text must be a string
- AC4: pass. 400 max must be a finite number
- AC5: pass via code and passing test only; the 10,001/10,000-character bodies could not be sent live.
- AC6: pass. 200 {"text":"hi"}
- AC7: pass. -1 gives 400; 0 gives 200 with empty text
- AC8: pass. "a😀b" with max 2 gives "a😀"
- AC9: pass. Trusted test output shows all tests passing.
