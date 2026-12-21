# End to end

The change is one test file with no runtime code, so the running pastebin app does not exercise it. I sent `GET /` to the app (200 OK, the app is up and the change leaves it unaffected). I checked the criteria against the diff and the trusted test output (`test-output.txt`).

1. Criterion 1 (Node built-ins only, no package change): pass. Evidence: diff imports, changed-files.txt.
2. Criterion 2 (missing or empty variables fail with a message naming them): pass. Evidence: readDbConfig and its unit tests.
3. Criterion 3 (SSLRequest sent, N or S accepted): pass. Evidence: stub test and the live test passed.
4. Criterion 4 (other answers fail): pass. Evidence: 'X' and 'NN' tests.
5. Criterion 5 (10 s timeout message): pass. Evidence: timeout test.
6. Criterion 6 (one log line, no values): pass. Evidence: test-output.txt.
7. Criterion 7 (test:factory passes): pass. Evidence: test-output.txt, 349 tests passed.
8. Criterion 8 (no worker/ or frontend/ change): pass. Evidence: changed-files.txt.
