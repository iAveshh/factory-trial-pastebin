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
