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
