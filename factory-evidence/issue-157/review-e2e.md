# End to end, issue-157

No route or page calls `clampNumber`, so the running app cannot exercise the helper. The requests below only show that the app starts and serves pages with this change. Each criterion's pass comes from reading `shared/clamp.ts` and from the factory's test run (`factory-evidence/issue-157/test-output.txt`).

Requests: `GET /` (200), `HEAD /` (200), `GET /doc/api` (200), `GET /live` (200). Screenshot of `/`: `review-e2e-1.png`.

1. `clampNumber(5, 1, 10)` returns 5: pass (test output, not through the app).
2. `clampNumber(-3, 1, 10)` returns 1: pass (test output, not through the app).
3. `clampNumber(42, 1, 10)` returns 10: pass (test output, not through the app).
4. Tests cover the three cases and pass: pass (`clamp.spec.ts`, 4 tests passed).
