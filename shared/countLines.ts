// Number of lines in a text. LF is the only line break (so CRLF counts once),
// and one LF at the very end closes the last line without starting another.
export function countLines(text: string): number {
  if (text === "") return 0
  let lineFeeds = 0
  for (let i = text.indexOf("\n"); i !== -1; i = text.indexOf("\n", i + 1)) lineFeeds++
  return text.endsWith("\n") ? lineFeeds : lineFeeds + 1
}
