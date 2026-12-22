import { JSON_NO_STORE_HEADERS, WorkerError } from "../common.js"

const MAX_BYTES = 1048576
const NEWLINE = 0x0a

function tooLarge(): WorkerError {
  return new WorkerError(413, `body too large (limit ${MAX_BYTES} bytes)`)
}

export async function handleLineCount(request: Request): Promise<Response> {
  const declared = Number(request.headers.get("Content-Length"))
  if (Number.isFinite(declared) && declared > MAX_BYTES) {
    throw tooLarge()
  }

  let total = 0
  let newlines = 0
  let last = -1
  if (request.body !== null) {
    const reader = request.body.getReader()
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.length
      if (total > MAX_BYTES) {
        await reader.cancel()
        throw tooLarge()
      }
      for (const byte of value) {
        if (byte === NEWLINE) newlines++
      }
      if (value.length > 0) last = value[value.length - 1]
    }
  }

  const lines = newlines + (total > 0 && last !== NEWLINE ? 1 : 0)
  return new Response(JSON.stringify({ lines }), { status: 200, headers: JSON_NO_STORE_HEADERS })
}
