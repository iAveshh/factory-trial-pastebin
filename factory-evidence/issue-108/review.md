# Review

Diff against `goshujin`: the change is `shared/maskDbUrl.ts` and `shared/test/maskDbUrl.spec.ts` only. Nothing in `worker/`, `frontend/` or `package.json` changed. After the merge of `goshujin` into the branch, `npm run test:factory` (41 files, 352 tests passed) and `npm run check:factory` were run again and passed.

## Spec compliance

- AC1: ticket example is tested and passes.
- AC2: password-free URLs (user only, no user, empty password, upper case) are returned unchanged.
- AC3: `not a url`, empty string, a secret-looking string and a multi-host URL give `<invalid url>` without the input.
- AC4: user, host, port, path and query are kept for database URLs; tested.
- AC5: only the global `URL` is used; no import and no dependency change.
- AC6: the spec file exists and passes in the `Shared` project.
- AC7: no file in `worker/` or `frontend/` changed.

## Findings

Both are open (not fixed). The approved spec accepts them; the approver should know them before anyone wires the helper into logging.

1. Open: a scheme-less string such as `user:pass@host:5432/db` (and a `jdbc:postgresql://user:pass@host/db` URL) parses with no password field, so it is returned unchanged with the password visible. The spec's Risks and Assumptions treat "not a URL" as "`new URL` throws".
2. Open: a password given as a `?password=` query parameter is not masked (spec non-goal).

No other findings. No dead code and no unrelated changes.
