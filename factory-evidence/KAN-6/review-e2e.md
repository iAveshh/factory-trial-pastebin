# End to end review

App at http://localhost:8787. I uploaded a 2048-byte paste with `review http POST /`. The API returned sizeBytes 2048, url /WsFw.

1. formatSize(2048) = "2.0 KB": pass. The paste view shows "Size: 2.0 KB" and "(2.0 KB)" (review-e2e-2.png). Unit test in diff.
2. formatSize(1024) = "1.0 KB" and formatSize(1536) = "1.5 KB": pass. Checked in utils.spec.ts and the toFixed(1) code. The app has no way to create these sizes directly.
3. formatSize(1023) = "1023 Bytes": pass. Checked in utils.spec.ts. The bytes branch is unchanged.
4. 1 MiB and above unchanged: pass. The MB, GB and TB branches are untouched, and tests cover them.
5. A 2048-byte paste shows "Size: 2.0 KB": pass (review-e2e-2.png).
6. Existing tests updated to one decimal: pass. The KB expectations in utils.spec.ts are updated (code inspection; the test suite was not run).
