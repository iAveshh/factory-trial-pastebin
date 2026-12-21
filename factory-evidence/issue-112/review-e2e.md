# End to end

The KV metadata cannot be read through the app, so criteria 1, 2, 4 and 5 are checked against the code and the trusted test results; the app was used for the response checks.

- AC1: pass. POST /api/ with `CF-Connecting-IP: 203.0.113.7` returned 200 (the stored metadata is covered by the passing test).
- AC2: pass. POST /api/ without the header returned 200.
- AC3: pass. GET and HEAD of the paste created with the header, and the POST response, contain no address in body or headers.
- AC4: pass by test (not observable through the app).
- AC5: pass by test (not observable through the app).
- AC6: pass. test-output.txt: 347 tests passed.
