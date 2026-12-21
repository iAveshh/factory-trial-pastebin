import { WorkerError } from "../common.js"

const MAX_TEXT_LENGTH = 10000

export async function handleWordCount(request: Request): Promise<Response> {
  const raw = await request.text()
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new WorkerError(400, 'request body must be JSON with a string field "text"')
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new WorkerError(400, 'field "text" must be a string')
  }
  const text = (parsed as Record<string, unknown>).text
  if (typeof text !== "string") {
    throw new WorkerError(400, 'field "text" must be a string')
  }
  if (text.length > MAX_TEXT_LENGTH) {
    throw new WorkerError(413, `field "text" is too long: at most ${MAX_TEXT_LENGTH} characters`)
  }
  const words = text.split(/\s+/).filter(Boolean).length
  return new Response(JSON.stringify({ words }), {
    status: 200,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  })
}
