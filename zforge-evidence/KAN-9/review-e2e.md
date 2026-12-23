# E2E review (KAN-9)

Created pastes via POST / on the running app and loaded their pages.

1. Paste expiring in about 3 days: PASS. Page shows "Expires: 2026-12-23 UTC (in 2 days)". The expiry was 3d minus a few seconds, so floor gives 2, as the spec's design says (review-e2e-1.png).
2. 1 day: PASS (not hit exactly through the app; a 25h paste, /d/Zn52, was loaded in review-e2e-3.png. The exact 24h boundary is covered by unit tests in utils.spec.ts and displayView.spec.tsx).
3. Under 24h: PASS. A 5h paste shows "Expires: 2026-12-21 UTC (today)" (review-e2e-2.png).
4. Already expired: PASS by unit tests only. An expired paste cannot be created in the running app.
5. Missing or invalid expireAt: PASS by existing and unchanged tests. The code guards on expireDate.
6. Tests updated, with a fixed clock: PASS (diff reviewed).
