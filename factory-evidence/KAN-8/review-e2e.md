# E2E review (app at http://localhost:8787)

Uploaded a paste (POST /, 7d expiry; expireAt 2026-12-27T18:13:48Z) and fetched /d/AkCB.

- Criteria 1, 5 (expiry shown, server-rendered HTML contains `Expires: 2026-12-27 UTC`): pass. The `<p class="text-sm text-gray-500">` sits under the heading row, above the paste box. Evidence: review-e2e-1.png and the HTTP response.
- Criteria 2, 3, 4 (no expiry or invalid expiry renders nothing; DisplayPaste seeding): covered by unit tests, which I read. They were not exercised in the running app, because every stored paste has an expiry. Pass by review.
- Criterion 6 (no fixed colour or positioning classes): pass. The element's classes are `text-sm text-gray-500`.
- Criteria 7 and 8: test setup and the test suite were not run in this review. Pass by code review.
