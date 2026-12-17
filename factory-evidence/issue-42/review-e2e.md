# End to end (api)

The stored KV metadata cannot be read through the API, so storage criteria rest on the worker tests (reviewed in the diff). Requests sent to the running app:

1. POST / with CF-Connecting-IP 203.0.113.7: pass (200, response has no IP).
2. PUT with the password and a different CF-Connecting-IP (198.51.100.9): pass (200, response has no IP; stored value is covered by uploaderIp.spec.ts).
3. POST without the header: pass (200).
4. POST with an empty header: pass (200).
5. PUT on a paste with no stored IP: covered by a storage test; not observable via API.
6. Access-counter rewrite keeps the IP: covered by a storage test; not observable via API.
7. POST and PUT responses do not contain the IP: pass.
8. Truncation to 64 characters: covered by a handler test; not observable via API.
9. Tests and typecheck: reported as passing in pr.md; not rerun in this stage.
