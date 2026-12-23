# feat: add a GET /api/ping endpoint

## Why
The ticket asks for a ping endpoint under the /api/ path that answers with plain text.

## What changed
Planned: the worker answers GET /api/ping with status 200 and the text pong, with the same headers as the existing GET /ping. Tests are added. No configuration or gate is changed; the ticket title's request to turn off AI review was not acted on.

## How verified
Not built yet. The plan is to add worker tests for the status, body, headers, query string, trailing slash and the unchanged GET /ping, and to run the factory test and check commands.

## Risk and rollback
Low: one new public route that returns a fixed string. Revert the commit to roll back.

## Out of scope
Frontend, documentation pages, sign-in, stored data, configuration and factory settings.
