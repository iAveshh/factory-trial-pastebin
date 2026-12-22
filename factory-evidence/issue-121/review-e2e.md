# End to end

- AC1: POST 'a\nb' -> 200 {"lines":2}. Pass.
- AC2: POST 'a\nb\n' -> 200 {"lines":2}. Pass.
- AC3: POST empty -> 200 {"lines":0}. Pass.
- AC6: GET /api/line-count -> 404 plain text, no line count. Pass.
- AC4, AC5, AC7, AC8: not sent to the app (the tool cannot write a CR byte or a 1 MiB body). Checked in the code and the trusted test run (9 lineCount tests passed).
