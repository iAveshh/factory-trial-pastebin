# Plan: sensible file sizes for empty and one-byte pastes (issue-15)

Tier: medium. Spec: factory-evidence/issue-15/spec.md (approved).

Only project commands used: `npm run test:factory` (stack.testCommand) and `npm run typecheck` (stack.buildCommand). `pnpm fmt` is not on the allowed list, so the tasks below hand-format to the existing style of `frontend/utils/utils.ts` (double quotes, no semicolons, 2-space indent). See the note at the end.

## Task 1: failing unit test for formatSize (criteria 1 to 4)

Files:
- Create `frontend/test/utils.spec.ts`

Step 1, write the test first:

```ts
import { describe, it, expect } from "vitest"
import { formatSize } from "../utils/utils.js"

describe("formatSize", () => {
  it("formats zero as 0 Bytes", () => {
    expect(formatSize(0)).toBe("0 Bytes")
  })

  it("formats one byte as 1 Byte", () => {
    expect(formatSize(1)).toBe("1 Byte")
  })

  it("keeps the plural Bytes label for 2 and 1023", () => {
    expect(formatSize(2)).toBe("2 Bytes")
    expect(formatSize(1023)).toBe("1023 Bytes")
  })

  it("keeps the KB, MB and GB outputs", () => {
    expect(formatSize(1024)).toBe("1.00 KB")
    expect(formatSize(1048576)).toBe("1.00 MB")
    expect(formatSize(1073741824)).toBe("1.00 GB")
  })
})
```

Step 2, run `npm run test:factory`. Expected: FAIL. The `formatSize(0)` assertion fails with `"0"` vs `"0 Bytes"`, and the `formatSize(1)` assertion fails with `"1 Bytes"` vs `"1 Byte"`. The other assertions in this file pass before the change.

Step 3, commit: `test: cover formatSize for 0 and 1 byte sizes`

## Task 2: fix formatSize (criteria 1 to 4)

Files:
- Modify `frontend/utils/utils.ts`, function `formatSize` (lines 24 to 35)

Change exactly two lines in the function:
- Line 25: `if (!size) return "0"` becomes `if (!size) return "0 Bytes"`. This also covers `NaN` and `undefined`, which the current guard already treats the same way (see spec assumptions).
- Insert after that line: `if (size === 1) return "1 Byte"`.

The KB, MB and GB branches and their `toFixed(2)` calls stay unchanged. The function should read:

```ts
export function formatSize(size: number): string {
  if (!size) return "0 Bytes"
  if (size === 1) return "1 Byte"
  if (size < 1024) {
    return `${size} Bytes`
  } else if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(2)} KB`
  } else if (size < 1024 * 1024 * 1024) {
    return `${(size / 1024 / 1024).toFixed(2)} MB`
  } else {
    return `${(size / 1024 / 1024 / 1024).toFixed(2)} GB`
  }
}
```

Step 1, run `npm run test:factory`. Expected: PASS for all of `frontend/test/utils.spec.ts` and for the existing `"5 Bytes"` assertion in `frontend/test/index.spec.tsx`.

Step 2, run `npm run typecheck`. Expected: exits 0.

Step 3, commit: `fix: show "0 Bytes" and "1 Byte" in formatSize`

## Acceptance criteria coverage

- Criterion 1 (`formatSize(0)` is `"0 Bytes"`): Task 1 test, Task 2 change line 1.
- Criterion 2 (`formatSize(1)` is `"1 Byte"`): Task 1 test, Task 2 new line.
- Criterion 3 (2 and 1023 keep the plural): Task 1 test, unchanged `< 1024` branch.
- Criterion 4 (KB, MB, GB unchanged): Task 1 test, unchanged branches.
- Criterion 5 (test added, fails before and passes after): Task 1 fails, Task 2 passes.
- Criterion 6 (formatter leaves no diff, test and typecheck pass): test and typecheck are run in Task 2. The formatter check is not runnable under this run's allowed commands; see the note.

## Note on the formatter check

Criterion 6 names `pnpm fmt` and CI rejects unformatted files (AGENTS.md). The run's allowed project commands do not include `pnpm fmt`, and the plan must not rely on it. The formatter check is UNVERIFIED in this run. The edits above follow the file's existing formatting, but nothing here proves it. The build must record that criterion 6 is only partly verified. CI and the human reviewer must confirm the format check.

## Note on test discovery

Task 1 assumes `npm run test:factory` (vitest run) picks up `frontend/test/utils.spec.ts`. The build must confirm this from the test output listing the four `formatSize` cases. If the file is not run, that is a blocker to report, not a reason to move the test elsewhere without a note.
