# Plan: show the paste size in KB with one decimal (KAN-6)

## Overview

Two small frontend changes: `formatSize` prints the KB range with exactly one decimal, and `DisplayPasteView` shows a "Size: ..." line for every paste kind. Three tasks, each leaving the tree green. Tests run with `npm run test:factory`; types and lint with `npm run check:factory`. No other project command is used, and no formatting step is planned.

## Findings from the code check

- `LIVE_MAX_BODY_BYTES` is `10 * 1024 * 1024` (`shared/live.ts`), so "Too large (max ...)" in `LivePaste.tsx` stays "10 MB". That string does not change.
- The `verifyFileSize` error text and `LivePostCard.tsx` change only for sizes between 1024 bytes and 1 MiB, and only through the shared formatter. No existing test asserts those strings in the KB range (grep for `KB` in tests finds only `frontend/test/utils.spec.ts`).
- The only existing tests to update are in `frontend/test/utils.spec.ts` (lines 48 to 55): "1 KB", "1.5 KB", "1.07 KB". Lines 49 and 52 become "1.0 KB" and "1.5 KB". Line 55, `formatSize(1100)`, is "1.07 KB" today and becomes "1.1 KB".
- Every paste kind (text, file, media, pending) reaches `DisplayPasteView` with a byte size: `pasteFile.size`, `pendingInfo.sizeBytes` or `mediaInfo.sizeBytes`. A text paste arrives as `pasteFile`. One size line covers all kinds.
- Edge case from the spec: 1048575 bytes shows "1024.0 KB". This is kept as is (cosmetic, noted in the spec). The MB branch is not changed.

## Task 1: `formatSize` uses one decimal in the KB range

Files: `frontend/test/utils.spec.ts`, `frontend/utils/utils.ts`.

1. Write the failing tests first in the `formatSize` describe block of `frontend/test/utils.spec.ts`:
   - Change the existing assertions: `formatSize(1024)` is "1.0 KB", `formatSize(1536)` is "1.5 KB", `formatSize(1100)` is "1.1 KB". Rename the test "trims trailing zeros in KB, MB and GB outputs" to "uses one decimal in KB and trims trailing zeros in MB and GB". The "1 MB" and "1 GB" assertions stay as they are.
   - Add a test: `formatSize(2048)` is "2.0 KB" and `formatSize(1023)` is "1023 Bytes".
   - Add a test that 1 MiB and above is unchanged: `formatSize(1048576)` is "1 MB" and `formatSize(1572864)` is "1.5 MB".
2. Run `npm run test:factory`. Expected: the new and changed KB assertions fail ("1 KB" received, "1.0 KB" expected). Other tests pass.
3. Implement: in `frontend/utils/utils.ts`, change the KB branch from `` `${Number((size / 1024).toFixed(2))} KB` `` to `` `${(size / 1024).toFixed(1)} KB` ``. Leave every other branch alone.
4. Run `npm run test:factory`. Expected: all tests pass.
5. Commit: `Show KB sizes with one decimal (KAN-6)`.

## Task 2: "Size: ..." line in the paste view

Files: `frontend/test/display.spec.tsx`, `frontend/pages/DisplayPasteView.tsx`.

1. Write the failing render tests first in `frontend/test/display.spec.tsx`, inside `describe("DisplayPaste")`, using the existing `mockPaste` helper, `vi.stubGlobal("location", ...)` and `render(<DisplayPaste config={__WRANGLER_CONFIG__} />)`:
   - Text paste: a 2048-byte `text/plain` body (`"a".repeat(2048)`) at `/d/abcd`. Expect `await screen.findByText("Size: 2.0 KB")` to be in the document.
   - Placeholder paste: reuse the setup of the existing "shows placeholder with load-anyway for oversized text" test (read it to copy its body and headers) and expect "Size: " followed by the `formatSize` value of its length. If its size is not in the KB range, assert only that a `Size: ` line is present (`findByText(/^Size: /)`).
   - Raw media paste: reuse the plain image test setup ("renders plain image via raw URL without downloading bytes") and assert `findByText(/^Size: /)`.
2. Run `npm run test:factory`. Expected: the three new tests fail (no element with the text).
3. Implement in `frontend/pages/DisplayPasteView.tsx`:
   - After `const displayFilename ...`, compute `const pasteSize = pasteFile?.size ?? pendingInfo?.sizeBytes ?? mediaInfo?.sizeBytes`.
   - Render, as the first child of the `<div className="w-full max-w-[64rem]">` after the header row (before the content box div), `{!isLoading && pasteSize !== undefined && <div className="text-sm text-gray-500">{`Size: ${formatSize(pasteSize)}`}</div>}`. A template string keeps it one text node so `findByText` matches. Leave the existing `(${formatSize(...)})` suffixes beside file names unchanged.
4. Run `npm run test:factory`. Expected: all tests pass, including `worker/test/ssr.spec.ts` and `worker/test/displayTitle.spec.ts`. If an SSR test asserts exact HTML and fails, update only that expectation to include the new line.
5. Commit: `Show the paste size above the content (KAN-6)`.

## Task 3: Final check

1. Run `npm run check:factory` (eslint and `tsc --noEmit`). Expected: no errors.
2. Run `npm run test:factory` once more. Expected: all tests pass.
3. No commit unless a fix is needed.

## Acceptance criteria map

| Criterion | Task |
| --- | --- |
| `formatSize(2048)` is "2.0 KB" | 1 |
| `formatSize(1024)` is "1.0 KB", `formatSize(1536)` is "1.5 KB" | 1 |
| `formatSize(1023)` is "1023 Bytes" | 1 |
| 1 MiB and above still format as MB, GB, TB | 1 (unchanged branches, MB assertions) |
| A 2048-byte paste in the paste view shows "Size: 2.0 KB" | 2 |
| Existing tests pass, KB expectations at one decimal | 1, 3 |

## Unverified and risks

- No browser check of the layout of the new line; the render tests check the text only.
- Other `formatSize` call sites (`verifyFileSize`, `LivePostCard.tsx`) change only through the shared formatter and are not tested separately.
- When `Content-Length` is missing, the placeholder's `sizeBytes` is 0, so the line reads "Size: 0 Bytes". This matches the existing "(0 Bytes)" beside the file name and is cosmetic.
- Rollback: revert the commits. No data or migration is involved.
