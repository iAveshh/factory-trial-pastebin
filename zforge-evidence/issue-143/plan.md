# Plan: add a POST /api/checksum endpoint (issue-143, KAN-14)

Tier: medium. Spec: `factory-evidence/issue-143/spec.md`.

Project commands used: `npm run test:factory` (tests) and `npm run check:factory` (eslint and tsc). Nothing else.

Files:

- Create `worker/handlers/handleChecksum.ts`: read the body up to the limit, hash it, build the response.
- Change `worker/index.ts`: one import and one route.
- Create `worker/test/checksum.spec.ts`: criteria 1 to 7.

## Task 1: The endpoint, tests first

### Step 1.1: Write the failing tests

Create `worker/test/checksum.spec.ts`:

```ts
import { expect, test } from "vitest"
import { createExecutionContext } from "cloudflare:test"
import { BASE_URL, workerFetch } from "./testUtils.js"

const CHECKSUM_URL = `${BASE_URL}/api/checksum`
const MAX_BYTES = 1048576
const ABC_SHA256 = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
const EMPTY_SHA256 = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"

async function sha256Hex(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  return Buffer.from(await crypto.subtle.digest("SHA-256", bytes)).toString("hex")
}

async function postChecksum(body?: BodyInit): Promise<Response> {
  return await workerFetch(createExecutionContext(), new Request(CHECKSUM_URL, { method: "POST", body }))
}

test("POST /api/checksum answers 200 with the SHA-256 of the body as no-store JSON", async () => {
  const resp = await postChecksum("abc")
  expect(resp.status).toStrictEqual(200)
  expect(await resp.text()).toStrictEqual(`{"sha256":"${ABC_SHA256}"}`)
  expect(resp.headers.get("Content-Type")).toStrictEqual("application/json")
  expect(resp.headers.get("Cache-Control")).toStrictEqual("no-store")
  expect(resp.headers.get("Access-Control-Allow-Origin")).toStrictEqual("*")
})

test("POST /api/checksum hashes zero bytes for an empty or absent body", async () => {
  for (const body of ["", undefined]) {
    const resp = await postChecksum(body)
    expect(resp.status).toStrictEqual(200)
    expect(await resp.json()).toStrictEqual({ sha256: EMPTY_SHA256 })
  }
})

test("POST /api/checksum hashes bytes that are not valid UTF-8 as they are", async () => {
  const bytes = new Uint8Array([0xff, 0xfe, 0x00, 0x80, 0xc3, 0x28])
  const resp = await postChecksum(bytes)
  expect(resp.status).toStrictEqual(200)
  expect(await resp.json()).toStrictEqual({ sha256: await sha256Hex(bytes) })
})

test("POST /api/checksum accepts a body of exactly 1048576 bytes", async () => {
  // a varying pattern, so chunks joined in the wrong order change the hash
  const bytes = Uint8Array.from({ length: MAX_BYTES }, (_, i) => i % 251)
  const resp = await postChecksum(bytes)
  expect(resp.status).toStrictEqual(200)
  expect(await resp.json()).toStrictEqual({ sha256: await sha256Hex(bytes) })
})

test("POST /api/checksum refuses a body of 1048577 bytes with 413", async () => {
  const resp = await postChecksum(new Uint8Array(MAX_BYTES + 1))
  expect(resp.status).toStrictEqual(413)
  expect(await resp.text()).toMatch(/^Error 413: /)
  expect(resp.headers.get("Access-Control-Allow-Origin")).toStrictEqual("*")
})

test("POST /api/checksum stops reading a streamed body without Content-Length at the limit", async () => {
  const chunkBytes = 65536
  const totalChunks = 64 // 4 MiB, four times the limit
  let pulled = 0
  const stream = new ReadableStream<Uint8Array<ArrayBuffer>>({
    pull(controller) {
      if (pulled === totalChunks) {
        controller.close()
        return
      }
      pulled++
      controller.enqueue(new Uint8Array(chunkBytes))
    },
  })
  const request = new Request(CHECKSUM_URL, { method: "POST", body: stream })
  expect(request.headers.get("Content-Length")).toBeNull()
  const resp = await workerFetch(createExecutionContext(), request)
  expect(resp.status).toStrictEqual(413)
  expect(pulled).toBeLessThan(totalChunks)
})

test("GET /api/checksum answers 404 without a checksum", async () => {
  const resp = await workerFetch(createExecutionContext(), new Request(CHECKSUM_URL))
  expect(resp.status).toStrictEqual(404)
  expect(await resp.text()).not.toContain("sha256")
})

test("only the exact /api/checksum pathname is special-cased", async () => {
  const resp = await workerFetch(
    createExecutionContext(),
    new Request(`${CHECKSUM_URL}/`, { method: "POST", body: "abc" }),
  )
  // the generic upload branch refuses a body that is not multipart/form-data
  expect(resp.status).toStrictEqual(400)
})
```

Run: `npm run test:factory`. Expected: FAIL. The six `POST /api/checksum ...` tests fail because the generic upload branch answers `400`. The `GET` test and the exact-pathname test already pass: they guard behaviour that must not change. All other spec files pass.

### Step 1.2: Write the handler

Create `worker/handlers/handleChecksum.ts`:

```ts
import { WorkerError } from "../common.js"

const MAX_CHECKSUM_BYTES = 1048576 // 1 MiB

// Counts the bytes while reading, so a body over the limit is never held in
// memory, whatever its Content-Length header says.
async function readBody(request: Request): Promise<Uint8Array<ArrayBuffer>> {
  const body: ReadableStream<Uint8Array> | null = request.body
  if (body === null) return new Uint8Array(0)

  const reader = body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_CHECKSUM_BYTES) {
      // the answer does not depend on how the cancellation ends
      reader.cancel().catch(() => undefined)
      throw new WorkerError(413, `payload too large (max ${MAX_CHECKSUM_BYTES} bytes allowed)`)
    }
    chunks.push(value)
  }

  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  return bytes
}

export async function handleChecksum(request: Request): Promise<Response> {
  const digest = await crypto.subtle.digest("SHA-256", await readBody(request))
  const sha256 = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("")
  return new Response(JSON.stringify({ sha256 }), {
    status: 200,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  })
}
```

The existing `streamToArrayBuffer` (`worker/ssrUtils.ts`) is not reused because it reads the whole stream without a limit. Add no log line and touch no storage binding.

### Step 1.3: Add the route

In `worker/index.ts`:

- After the `handleDelete` import, add `import { handleChecksum } from "./handlers/handleChecksum.js"`.
- In `handleNormalRequest`, directly before `if (request.method === "POST") {`, add:

```ts
  if (request.method === "POST" && new URL(request.url).pathname === "/api/checksum") {
    return await handleChecksum(request)
  }
```

`handleRequest` already adds the CORS header and turns the `WorkerError` into `Error 413: ...`. Leave it unchanged.

Run: `npm run test:factory`. Expected: PASS, all spec files.

### Step 1.4: Run the build command

Run: `npm run check:factory`. Expected: passes (exit 0, no eslint or tsc error). Fix any type or lint error in the three files above only, then run both commands again.

### Step 1.5: Commit

Commit the three files with the message `feat: add POST /api/checksum (#143)`.

## Acceptance criteria mapping

All are covered by Task 1, in `worker/test/checksum.spec.ts`.

| Criterion | Test |
| --- | --- |
| 1. `abc` | "answers 200 with the SHA-256 of the body as no-store JSON" |
| 2. Empty body | "hashes zero bytes for an empty or absent body" |
| 3. 1048577 bytes gives 413 | "refuses a body of 1048577 bytes with 413" |
| 4. 1048576 bytes gives 200 | "accepts a body of exactly 1048576 bytes" |
| 5. `GET` gives 404 | "GET /api/checksum answers 404 without a checksum" |
| 6. Streamed, no `Content-Length` | "stops reading a streamed body without Content-Length at the limit" |
| 7. Not valid UTF-8 | "hashes bytes that are not valid UTF-8 as they are" |
| 8. Tests pass in `npm run test:factory` | Steps 1.3 and 1.4 |

## Notes

- The tests need none of the local services, so they read no `FACTORY_*` variable.
- No change to the frontend, sign-in, documentation, dependencies or configuration.
- Rollback: revert the commit.
