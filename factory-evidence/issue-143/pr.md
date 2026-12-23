# feat: add a POST /api/checksum endpoint

## Why
A person who uploads a paste from a script cannot check that the text arrived unchanged, because no endpoint gives a checksum of a text.

## What changed
Planned, not yet built: the worker gets `POST /api/checksum`, which answers with the SHA-256 of the raw request body and refuses a body over 1 MiB with status 413. Nothing is stored or logged. The endpoint needs no sign-in.

## How verified
Not built yet. The plan is to add worker tests for a known text, an empty body, the size limit on both sides and a GET request, and to run them with the project's factory test command.

## Risk and rollback
The endpoint is public, also on a private deployment, and costs request and CPU time only. Reverting the commit removes it; there is no data or configuration to undo.

## Out of scope
The frontend, sign-in, documentation pages and any stored data.
