# E2E
- AC1: pass (diff shows one in-place section)
- AC2: pass. GET /ping?x=1 -> 200, text/plain;charset=UTF-8, no-store, pong. Screenshot review-e2e-1.png.
- AC3: pass. Query ignored confirmed; GET /health returns JSON with version.
- AC4: pass (changed files: doc/api.md only)
- AC5: pass (ping.spec.ts passed in trusted test output)
