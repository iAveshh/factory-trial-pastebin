# Review KAN-6

Tests and checks passed (`test-result.json`, exit code 0: 319 tests, eslint and tsc clean). The workflow reruns them after this run, because commit a140183 came after the recorded run.

## Spec compliance

- `formatSize(2048)` gives "2.0 KB", 1024 gives "1.0 KB", 1536 gives "1.5 KB", 1023 gives "1023 Bytes": covered in `frontend/test/utils.spec.ts`.
- MB, GB and TB branches are unchanged; tests cover 1 MiB and 1.5 MiB.
- The paste view shows "Size: ..." for text, placeholder and raw media pastes: render tests in `frontend/test/display.spec.tsx` (2048 bytes gives "Size: 2.0 KB").

## Findings

1. Minor, resolved: sizes just under 1 MiB (for example 1048575 bytes) rendered as "1024.0 KB". Commit a140183 switches to MB once the KB value would round to 1024.0 (`size / 1024 < 1023.95`). The new test checks 1048575 gives "1 MB" and 1048524 gives "1023.9 KB".
2. Minor, open: the file paste kind has no dedicated render test. It shares the `pasteFile?.size` path with text pastes, which is tested.

No unrelated changes, no dead code.
