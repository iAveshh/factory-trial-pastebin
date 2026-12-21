import { WorkerError } from "../common.js"

const MAX_TEXT_CHARACTERS = 10000

export async function handleTruncate(request: Request): Promise<string> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    throw new WorkerError(400, "body must be JSON")
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new WorkerError(400, "body must be a JSON object")
  }
  const { text, max } = body as { text?: unknown; max?: unknown }
  if (typeof text !== "string") {
    throw new WorkerError(400, "text must be a string")
  }
  if (typeof max !== "number" || !Number.isFinite(max)) {
    throw new WorkerError(400, "max must be a finite number")
  }
  if (max < 0) {
    throw new WorkerError(400, "max must not be negative")
  }
  const chars = Array.from(text)
  if (chars.length > MAX_TEXT_CHARACTERS) {
    throw new WorkerError(413, `text is too long: at most ${MAX_TEXT_CHARACTERS} characters`)
  }
  return chars.slice(0, Math.floor(max)).join("")
}
