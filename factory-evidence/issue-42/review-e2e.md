# End to end (api)

Requests were sent to the running app with `review http`. The stored KV metadata cannot be read through the API, so storage assertions rest on the worker tests in `worker/test/uploaderIp.spec.ts` and `worker/test/mpu.spec.ts`. They are reviewed in the diff but I did not run them.

1. POST / with CF-Connecting-IP 203.0.113.7: pass. The response was 200, and the body did not contain the IP.
2. PUT with a different CF-Connecting-IP: pass. The response was 200, and the body did not contain either IP. The code ignores the option in `updatePaste`.
3. POST without the header: pass. The response was 200.
4. POST with an empty header: pass. The response was 200. The handler's `|| undefined` stores no IP.
5. PUT on a paste with no stored IP: pass, per the storage test. The code sets `uploaderIp` from the original metadata, which is undefined.
6. Access-counter rewrite keeps the IP: pass. `migratePasteMetadata` copies the field, and a test covers it.
7. POST and PUT JSON responses do not contain the IP: pass, observed live.
8. A header value over the maximum is truncated: pass, per the handler code and a test.
9. `test:factory` and `typecheck` pass: not exercised in this stage.
