# E2E

- Uploaded a paste (POST / with form c, e=30s), then GET /d/<name>: server HTML contains `Expires: 2026-12-20 UTC`, matching `expireAt` in __PASTE_DATA__. Criterion 5: pass. Screenshot: review-e2e-1.png.
- Criteria 1-4, 6-8 are component and unit-test behaviours; the diff's tests cover them (with, without and invalid expireAt; classes; DisplayPaste seeding and client-only path). Criterion 1 also confirmed in the rendered format (`Expires: <date> UTC`, classes `text-sm text-gray-500`): pass.
- Client-only path shows no expiry by design (d-1 answered).
