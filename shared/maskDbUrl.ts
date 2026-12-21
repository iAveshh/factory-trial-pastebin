const INVALID_URL = "<invalid url>"
const MASK = "***"

/** Hide the password of a database URL so it is safe to log. */
export function maskDbUrl(url: string): string {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return INVALID_URL
  }
  if (parsed.password === "") return url
  parsed.password = MASK
  return parsed.toString()
}
