# Plan: POST /api/word-count (issue-127, #127, KAN-13)

Spec: `factory-evidence/issue-127/spec.md`. Tier: medium.

**Goal:** the worker answers `POST /api/word-count` with `{"words":<number>}`, refuses bodies over 1 MiB with 413, and stores and logs nothing.

**Architecture:** a new handler `worker/handlers/handleWordCount.ts` reads the body stream and returns the count. `worker/index.ts` routes to it and builds the JSON response. No new dependency, no configuration change.

**Commands** (the only ones used):

- Install, if `node_modules` is missing: `npx --yes pnpm@10 install --frozen-lockfile`
- Tests: `npm run test:factory`
- Lint and type check: `npm run check:factory`

## Task 1: endpoint and word counting (criteria 1, 2, 3, 4, 6)

Files: create `worker/test/wordCount.spec.ts`, create `worker/handlers/handleWordCount.ts`, modify `worker/index.ts`.

- [ ] **Step 1: write the failing tests** in `worker/test/wordCount.spec.ts`:

```ts
import { describe, expect, test, vi } from "vitest"
import { createExecutionContext, env } from "cloudflare:test"
import { BASE_URL, workerFetch } from "./testUtils.js"

const URL_WORD_COUNT = `${BASE_URL}/api/word-count`

function streamOf(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder()
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk))
      controller.close()
    },
  })
}

async function post(body?: BodyInit) {
  const ctx = createExecutionContext()
  return await workerFetch(ctx, new Request(URL_WORD_COUNT, { method: "POST", body }))
}

async function expectWords(body: BodyInit | undefined, words: number) {
  const resp = await post(body)
  expect(resp.status).toStrictEqual(200)
  expect(await resp.text()).toStrictEqual(`{"words":${words}}`)
}

describe("POST /api/word-count", () => {
  test("counts words and answers no-store JSON with CORS", async () => {
    const resp = await post("a b")
    expect(resp.status).toStrictEqual(200)
    expect(await resp.text()).toStrictEqual('{"words":2}')
    expect(resp.headers.get("Content-Type")).toStrictEqual("application/json")
    expect(resp.headers.get("Cache-Control")).toStrictEqual("no-store")
    expect(resp.headers.get("Access-Control-Allow-Origin")).toStrictEqual("*")
  })

  test("ignores leading, repeated and trailing separators", async () => {
    await expectWords("  a\n\nb ", 2)
  })

  test("answers 0 for no body, an empty body and only separators", async () => {
    await expectWords(undefined, 0)
    await expectWords("", 0)
    await expectWords("  \t\r\n\r\n\t ", 0)
  })

  test("separates on tab and carriage return, not on a non-breaking space", async () => {
    await expectWords("a\tb\rc", 3)
    await expectWords("a\u00a0b", 1)
  })

  test("counts a word split across chunks once", async () => {
    await expectWords(streamOf(["he", "llo wor", "ld"]), 2)
  })

  test("stores and logs nothing", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) => vi.spyOn(console, m))
    const kvBefore = (await env.PB.list()).keys.length
    const r2Before = (await env.R2.list()).objects.length
    await expectWords("secret text", 2)
    expect((await env.PB.list()).keys.length).toStrictEqual(kvBefore)
    expect((await env.R2.list()).objects.length).toStrictEqual(r2Before)
    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled()
      spy.mockRestore()
    }
  })
})

test("GET /api/word-count answers 404 and no word count", async () => {
  const ctx = createExecutionContext()
  const resp = await workerFetch(ctx, new Request(URL_WORD_COUNT))
  expect(resp.status).toStrictEqual(404)
  expect(await resp.text()).not.toContain('"words"')
})
```

- [ ] **Step 2: run** `npm run test:factory`. Expected: the `POST /api/word-count` tests fail, because the request still reaches the upload handler. The `GET` test already passes.

- [ ] **Step 3: create** `worker/handlers/handleWordCount.ts`:

```ts
// space, tab, carriage return and newline: ASCII, so never part of a multi-byte UTF-8 character
const SEPARATORS = new Set([0x20, 0x09, 0x0d, 0x0a])

// Counts the words of a body chunk by chunk, without keeping or decoding it.
export async function countWords(body: ReadableStream<Uint8Array> | null): Promise<number> {
  if (body === null) return 0
  const reader = body.getReader()
  let words = 0
  let inWord = false // carried over chunks, so a split word counts once
  while (true) {
    const { done, value } = await reader.read()
    if (done) return words
    for (const byte of value) {
      const isSeparator = SEPARATORS.has(byte)
      if (!isSeparator && !inWord) words++
      inWord = !isSeparator
    }
  }
}
```

- [ ] **Step 4: route it** in `worker/index.ts`. Add the import after the `handleDelete` import:

```ts
import { countWords } from "./handlers/handleWordCount.js"
```

In `handleNormalRequest`, insert between the `/limits` branch and `if (request.method === "POST")`:

```ts
  if (request.method === "POST" && new URL(request.url).pathname === "/api/word-count") {
    const words = await countWords(request.body)
    return new Response(JSON.stringify({ words }), {
      status: 200,
      headers: JSON_NO_STORE_HEADERS,
    })
  }
```

- [ ] **Step 5: run** `npm run test:factory`. Expected: all tests pass. Then `npm run check:factory`. Expected: passes.

- [ ] **Step 6: commit** `worker/test/wordCount.spec.ts`, `worker/handlers/handleWordCount.ts`, `worker/index.ts` with `feat: add POST /api/word-count (issue-127, KAN-13)`.

## Task 2: 1 MiB limit (criterion 5)

Files: modify `worker/test/wordCount.spec.ts`, `worker/handlers/handleWordCount.ts`.

- [ ] **Step 1: add the failing tests** at the end of `worker/test/wordCount.spec.ts`:

```ts
describe("POST /api/word-count size limit", () => {
  const MAX = 1048576
  const TOO_LARGE = `Error 413: text is too large (max ${MAX} bytes)\n`

  test("accepts exactly 1048576 bytes", async () => {
    await expectWords("a".repeat(MAX), 1)
    await expectWords(streamOf(["a".repeat(MAX - 1), "b"]), 1)
  })

  test("refuses 1048577 bytes", async () => {
    const resp = await post("a".repeat(MAX + 1))
    expect(resp.status).toStrictEqual(413)
    expect(await resp.text()).toStrictEqual(TOO_LARGE)
    expect(resp.headers.get("Access-Control-Allow-Origin")).toStrictEqual("*")
  })

  test("refuses a streamed body with no declared length", async () => {
    const ctx = createExecutionContext()
    const req = new Request(URL_WORD_COUNT, { method: "POST", body: streamOf(["a".repeat(MAX), "b"]) })
    expect(req.headers.get("Content-Length")).toBeNull()
    const resp = await workerFetch(ctx, req)
    expect(resp.status).toStrictEqual(413)
    expect(await resp.text()).toStrictEqual(TOO_LARGE)
  })

  test("stops reading once the limit is passed", async () => {
    const chunk = new Uint8Array(65536).fill(0x61)
    let pulled = 0
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (pulled === 64) return controller.close()
        pulled++
        controller.enqueue(chunk.slice())
      },
    })
    const resp = await post(body)
    expect(resp.status).toStrictEqual(413)
    expect(pulled).toBeLessThan(32)
  })
})
```

- [ ] **Step 2: run** `npm run test:factory`. Expected: the three refusal tests fail with status 200 instead of 413. The "exactly 1048576" test passes.

- [ ] **Step 3: enforce the limit** in `worker/handlers/handleWordCount.ts`. Add at the top:

```ts
import { WorkerError } from "../common.js"

const MAX_WORD_COUNT_BYTES = 1048576
```

Add `let size = 0` next to `let words = 0`, and insert this between `if (done) return words` and the `for` loop:

```ts
    // count the bytes read: Content-Length may be missing or wrong
    size += value.byteLength
    if (size > MAX_WORD_COUNT_BYTES) {
      await reader.cancel()
      throw new WorkerError(413, `text is too large (max ${MAX_WORD_COUNT_BYTES} bytes)`)
    }
```

- [ ] **Step 4: run** `npm run test:factory`. Expected: all tests pass.

- [ ] **Step 5: commit** both files with `feat: refuse word-count bodies over 1 MiB (issue-127, KAN-13)`.

## Task 3: final verification (criterion 7)

- [ ] **Step 1: run** `npm run test:factory`. Expected: passes.
- [ ] **Step 2: run** `npm run check:factory`. Expected: passes.

No commit: this task changes no file.

## Criteria coverage

| Criterion | Task |
| --- | --- |
| 1, 2, 3, 4, 6 | 1 |
| 5 | 2 |
| 7 | 1, 2, 3 |
