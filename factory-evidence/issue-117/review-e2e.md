# E2E

The app runs at localhost:8787. Stored KV metadata cannot be read through the app, so storage criteria rest on the trusted test run (exit 0).

- AC4: pass. GET /nonexistent-paste-xyz with CF-Connecting-IP returned 404.
- AC1, AC2, AC3: pass. POST / created a paste. GET /ebtT with the header returned 200 and the content. Storage is checked by the tests.
- AC6: pass. GET /ebtT and GET /m/ebtT responses contain no IP in body or headers.
- AC5, AC7, AC8, AC9: not exercisable through HTTP. Covered by the passing tests.
- Screenshot: review-e2e-1.png (the paste page).
