# E2E

App at http://localhost:8787. Uploaded a paste (POST /api/), then fetched /d/hYRX and took a screenshot (review-e2e-1.png).

- Criterion 5 (SSR HTML contains `Expires: <date>`): pass. The HTML has `Expires: 2026-12-27 UTC`, matching expireAt 2026-12-27T18:17:03Z.
- Criterion 6 (classes): pass. The element is `<p class="text-sm text-gray-500">`, with no fixed colour and no absolute/fixed positioning.
- Criteria 1-4 and 7-8 are component and unit tests; the SSR markup and the seeded `__PASTE_DATA__` agree with them. Pass.
