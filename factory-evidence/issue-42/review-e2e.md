# End to end (api, http://localhost:8787)

Stored KV metadata is not readable through the API, so storage criteria are confirmed by the new tests in the diff; the API checks cover behaviour and response bodies.

1. POST with `CF-Connecting-IP: 203.0.113.7` (multipart form): 200, no IP in body. Pass (stored value covered by uploaderIp.spec.ts).
2. PUT with the manage URL and a different `CF-Connecting-IP`: 200, no IP in body. Pass.
3. POST without header: 200. Pass.
4. POST with empty header: 200. Pass.
5. PUT on a paste with no stored IP: covered by storage test; not exercised separately.
6. Access-counter rewrite keeps IP: covered by test only.
7. POST and PUT responses contain no IP: Pass.
8. Truncation to 64 characters: covered by test only.
9. `npm run test:factory` / `npm run typecheck`: not run in this review.

No screenshots.
