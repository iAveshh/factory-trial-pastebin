// Shortens a long string for a log line. Lengths are UTF-16 code units; a shortened result is max + 3 long.
export function truncateForLog(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max)}...`
}
