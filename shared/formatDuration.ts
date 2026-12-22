/** Formats a millisecond duration as `ms`, `s` (at most one decimal) or `Xm Ys`, truncating; throws RangeError if negative or not finite. */
export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) throw new RangeError(`invalid duration: ${ms}`)
  if (ms < 1000) return `${Math.floor(ms)}ms`
  if (ms < 60000) return `${Math.floor(ms / 100) / 10}s`
  return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`
}
