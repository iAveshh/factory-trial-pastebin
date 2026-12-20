# End to end

Exercised against http://localhost:8787 (api + browser). I uploaded a 2112-byte file paste (the form upload added a few bytes over 2048) and viewed it at /d/ifBi.

1. `formatSize(2048)` is "2.0 KB": pass (unit test in the diff; the paste view shows "2.1 KB" for 2112 bytes, one decimal).
2. `formatSize(1024)` is "1.0 KB" and `formatSize(1536)` is "1.5 KB": pass (unit tests in the diff).
3. `formatSize(1023)` is "1023 Bytes": pass (unit test in the diff).
4. MB, GB and TB unchanged: pass (tests in the diff). 1048575 now gives "1 MB".
5. The paste view shows "Size: <KB>": pass. `review-e2e-1.png` shows "Size: 2.1 KB" above the content.
6. Existing tests updated to one decimal: pass (diff reviewed).
