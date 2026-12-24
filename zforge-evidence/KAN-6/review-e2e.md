# End to end

Created a 2048-byte paste (POST /, size 2048, url /jcQ4) and a 5-byte paste on the running app.

- Criterion 5 (2048-byte paste shows "Size: 2.0 KB"): pass. Evidence: review-e2e-1.png shows "Size: 2.0 KB" above the paste.
- Criteria 1-4 and 6 (formatSize behaviour, existing tests): pass by the unit tests in frontend/test/utils.spec.ts (2048 gives 2.0 KB, 1024 gives 1.0 KB, 1536 gives 1.5 KB, 1023 gives 1023 Bytes, 1 MiB and above unchanged). The UI result for 2048 bytes agrees.
