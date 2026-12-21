# End to end

The change is one test file (`shared/test/dbping.spec.ts`) with no runtime code, so the running app is unaffected. I sent `GET /` to the app and it returned 200 with the pastebin page.

Criteria (checked by reading the diff; they concern the test, not the app):

1. Imports only node:net and vitest: pass.
2. Missing or empty FACTORY_DB_HOST or FACTORY_DB_PORT fails naming the variable, never skipped: pass.
3. Sends the 8-byte SSLRequest and accepts N or S: pass.
4. Any other answer fails: pass.
5. 10 second timeout message: pass.
6. One log line naming the variables only, no values: pass.
7. `npm run test:factory` includes the test: not run by me; the verify stage covers it.
8. No change under worker/ or frontend/: pass.
