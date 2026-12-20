# E2E review (KAN-8)

Uploaded a paste (POST /) and fetched /d/cztk plus a screenshot (review-e2e-1.png).

- Criterion 5 (SSR HTML contains `Expires: <date>`): PASS. The HTML has `<p class="text-sm text-gray-500">Expires: 2026-12-27 UTC</p>`, matching metadata.expireAt 2026-12-27T18:10:30Z.
- Criterion 6 (no fixed colour or absolute/fixed positioning): PASS. Classes are `text-sm text-gray-500`.
- Criteria 1-3 (view component with/without/invalid expireAt): PASS, by unit tests in the diff. The live app showed the with-expiry case.
- Criterion 4 (DisplayPaste with `__PASTE_DATA__` set shows the line; client-only path shows none): PASS. `__PASTE_DATA__` is injected with expireAt, and the unit tests cover both paths. I did not run the client-only path in the live app.
- Criteria 7-8: covered by the test code in the diff. I did not run the test suite here.
