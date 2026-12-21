import { WorkerError } from "../common.js"

export const MAX_TEXT_LENGTH = 10000

const BAD_BODY = 'request body must be JSON with a string field "text"'

/**
 * Returns the length of `text` in UTF-16 code units (JS string length), so an
 * emoji counts as 2. The MAX_TEXT_LENGTH limit uses the same measure.
 */
export async function handleTextLength(request: Request): Promise<Response> {
  const raw = await request.text()
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new WorkerError(400, BAD_BODY)
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new WorkerError(400, BAD_BODY)
  }
  const text = (parsed as Record<string, unknown>).text
  if (typeof text !== "string") {
    throw new WorkerError(400, BAD_BODY)
  }
  if (text.length > MAX_TEXT_LENGTH) {
    throw new WorkerError(413, `field "text" is too long: at most ${MAX_TEXT_LENGTH} characters`)
  }
  return new Response(JSON.stringify({ length: text.length }), {
    status: 200,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  })
}
