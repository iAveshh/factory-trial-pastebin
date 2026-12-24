// Keeps the start and the end of a long text. Lengths are UTF-16 code units, so a cut can split a surrogate pair.
export function shortenMiddle(text: string, max: number): string {
  if (max < 3) {
    throw new RangeError(`max must be at least 3, got ${max}`)
  }
  if (text.length <= max) {
    return text
  }
  const kept = max - 1
  const start = text.slice(0, Math.ceil(kept / 2))
  const end = text.slice(text.length - Math.floor(kept / 2))
  return `${start}…${end}`
}
