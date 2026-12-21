# End to end

1. Footer contains `Version: 1.0.0`: pass (review-e2e-1.png; GET /version returns 1.0.0).
2. Old `v1.0.0` text gone: pass (review-e2e-1.png shows only "Version: 1.0.0").
3. Terms & Conditions and Repository links remain: pass (review-e2e-1.png).
4. Drift test VERSION vs package.json: not runnable via the app; read in diff (worker/test/version.spec.ts), correct.
5. `npm run test:factory`: not run by the reviewer; run by the factory.
