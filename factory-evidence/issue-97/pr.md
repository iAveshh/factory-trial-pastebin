# Read the test database address from FACTORY_DB_URL (issue-97)

## Why
Code that only has `FACTORY_DB_URL` cannot find the test database because nothing parses the URL form.

## What changed
Planned: a new `shared/dbConfig.ts` that parses a Postgres URL into host, port (default 5432) and database, and reads `FACTORY_DB_URL` with a clear error when it is missing. A new test file in the `Shared` project covers the parser and adds one live check that sends a Postgres SSLRequest over `node:net` and expects `N` or `S`, with a 10-second timeout. Only Node built-ins are used.

## How verified
Not built yet. The plan is to run the Shared project tests, including the live test against the factory's test database.

## Risk and rollback
Low: a new helper and its test only. Errors and logs never show the password or the URL. Rollback is deleting the two new files.

## Out of scope
Anything in `worker/` or `frontend/`, and wiring the helper into application code.
