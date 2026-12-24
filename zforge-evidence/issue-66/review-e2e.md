# E2E

1. PASS: GET / footer contains `<p class="text-sm">v1.0.0</p>`; matches GET /version (1.0.0). Screenshot review-e2e-1.png.
2. PASS: version is its own `<p>`, separate from the links paragraph; both links keep their hrefs.
3. PASS: class `text-sm` only, inherits colour; readable.
4. PASS: block-level `<p>`, no absolute/fixed positioning; screenshot shows it centred below links.
5. PASS: the new test in index.spec.tsx covers the above (diff review).
6. PASS: only PasteBin.tsx and the test changed; live and display pages untouched.
