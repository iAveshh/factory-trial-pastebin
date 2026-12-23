# End to end (issue-149)

`truncateForLog` has no caller (a non-goal of the spec), so no request or page can run it. The requests below only show that the app still starts and serves pages. They do not prove any criterion.

## App smoke check: pass

- `GET /`: 200
- `HEAD /`: 200
- `GET /doc/api`: 200
- Screenshot of `/`: the page renders (`review-e2e-1.png`)

## Criteria

Not exercised end to end. Each was checked against the code and the factory's trusted test run (`test-output.txt`, exit 0).

1. `("abcdef", 3)` -> `"abc..."`: met by test "truncateForLog shortens a string longer than max".
2. `("abc", 3)` -> `"abc"`: met by test "truncateForLog keeps a string of length max".
3. `("", 0)` -> `""`: met by test "truncateForLog keeps an empty string with max 0".
4. Tests cover 1 to 3 and pass in `npm run test:factory`: met (350 tests in 42 files passed).
