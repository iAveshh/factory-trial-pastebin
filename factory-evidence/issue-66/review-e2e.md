# E2E
Exercised GET / and a screenshot (review-e2e-1.png) of the running app.
- Criterion 1: pass. Footer contains `<p class="text-sm">v1.0.0</p>`.
- Criterion 2: pass. Separate `<p>`; the links keep their hrefs.
- Criterion 3: pass. Only `text-sm`, with inherited colour.
- Criterion 4: pass. Block-level paragraph, no positioning classes.
- Criterion 5: pass by diff review. The new test covers the display and the class checks (not run here).
- Criterion 6: pass by diff review. Only PasteBin.tsx changed among the pages.
