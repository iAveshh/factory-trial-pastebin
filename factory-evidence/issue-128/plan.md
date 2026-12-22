# Plan: POST /api/byte-count (issue-128)

Spec: `factory-evidence/issue-128/spec.md`. Tier: medium. One task: the endpoint and its tests are one small change, and the tree stays green after it.

## Task 1: count the request body bytes

Files:

- Create: `worker/test/byteCount.spec.ts`
- Modify: `worker/index.ts`

### Step 1: install dependencies

Run: `npx --yes pnpm@10 install --frozen-lockfile`
Expected: exits 0, lockfile unchanged.

### Step 2: write the failing tests

Create `worker/test/byteCount.spec.ts`:

```ts
import { expect, test } from "vitest"
import { createExecutionContext } from "cloudflare:test"
import { BASE_URL, workerFetch } from "./testUtils.js"

const URL_PATH = `${BASE_URL}/api/byte-count`
const MAX_BYTES = 1048576

function post(body?: BodyInit) {
  return workerFetch(createExecutionContext(), new Request(URL_PATH, { method: "POST", body }))
}

async function expectCount(body: BodyInit | undefined, bytes: number) {
  const resp = await post(body)
  expect(resp.status).toStrictEqual(200)
  expect(resp.headers.get("Content-Type")).toStrictEqual("application/json")
  expect(resp.headers.get("Cache-Control")).toStrictEqual("no-store")
  expect(resp.headers.get("Access-Control-Allow-Origin")).toStrictEqual("*")
  expect(await resp.text()).toStrictEqual(JSON.stringify({ bytes }))
}

test("POST /api/byte-count counts an ASCII body", async () => {
  await expectCount("a b", 3)
})

test("POST /api/byte-count counts bytes, not characters", async () => {
  await expectCount("é", 2)
})

test("POST /api/byte-count counts an empty or missing body as 0", async () => {
  await expectCount("", 0)
  await expectCount(undefined, 0)
})

test("POST /api/byte-count accepts a body of exactly 1 MiB", async () => {
  await expectCount(new Uint8Array(MAX_BYTES), MAX_BYTES)
})

test("POST /api/byte-count refuses a body over 1 MiB with 413", async () => {
  const resp = await post(new Uint8Array(MAX_BYTES + 1))
  expect(resp.status).toStrictEqual(413)
  expect(resp.headers.get("Access-Control-Allow-Origin")).toStrictEqual("*")
})

test("POST /api/byte-count refuses an oversized stream without Content-Length", async () => {
  let sent = 0
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (sent > MAX_BYTES) {
        controller.close()
        return
      }
      const chunk = new Uint8Array(65536)
      sent += chunk.byteLength
      controller.enqueue(chunk)
    },
  })
  const request = new Request(URL_PATH, { method: "POST", body: stream })
  expect(request.headers.get("Content-Length")).toBeNull()
  const resp = await workerFetch(createExecutionContext(), request)
  expect(resp.status).toStrictEqual(413)
})

test("GET /api/byte-count does not return a byte count", async () => {
  const resp = await workerFetch(createExecutionContext(), new Request(URL_PATH))
  expect(resp.status).toStrictEqual(404)
  expect(await resp.text()).not.toContain('"bytes"')
})
```

### Step 3: run the tests and see them fail

Run: `npm run test:factory`
Expected: the `POST` tests in `byteCount.spec.ts` fail, because the request still reaches paste creation and gets an error status instead of `200` or `413`. The `GET` test passes already (it pins today's behaviour). All other tests pass.

### Step 4: implement

In `worker/index.ts`, add below the `JSON_NO_STORE_HEADERS` constant:

```ts
const BYTE_COUNT_MAX_BYTES = 1048576

// counts chunk by chunk so that an oversized body is never held in memory
async function countBodyBytes(body: ReadableStream<Uint8Array> | null): Promise<number> {
  if (body === null) return 0
  const reader = body.getReader()
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return total
    total += value.byteLength
    if (total > BYTE_COUNT_MAX_BYTES) {
      await reader.cancel()
      throw new WorkerError(413, `body exceeds ${BYTE_COUNT_MAX_BYTES} bytes`)
    }
  }
}
```

In `handleNormalRequest`, directly before `if (request.method === "POST") {`:

```ts
  if (request.method === "POST" && new URL(request.url).pathname === "/api/byte-count") {
    const bytes = await countBodyBytes(request.body)
    return new Response(JSON.stringify({ bytes }), {
      status: 200,
      headers: JSON_NO_STORE_HEADERS,
    })
  }
```

Do not add any log line or storage call. `handleRequest` already turns the `WorkerError` into a `413` text response and adds the CORS header.

### Step 5: verify

Run: `npm run test:factory`
Expected: all tests pass, including `worker/test/byteCount.spec.ts`.

Run: `npm run check:factory`
Expected: passes (eslint and `tsc --noEmit`).

### Step 6: commit

```
feat: add POST /api/byte-count endpoint (issue-128)
```

## Acceptance criteria coverage

| Criterion | Test in `byteCount.spec.ts` |
| --- | --- |
| 1 (`a b` gives 3) | counts an ASCII body |
| 2 (`é` gives 2) | counts bytes, not characters |
| 3 (empty gives 0) | counts an empty or missing body as 0 |
| 4 (1048576 accepted) | accepts a body of exactly 1 MiB |
| 5 (1048577 gives 413) | refuses a body over 1 MiB with 413; refuses an oversized stream |
| 6 (`GET` gives no count) | GET does not return a byte count |
| 7 (tests pass) | step 5 |
