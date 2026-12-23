/**
 * Brings a number into the range from `min` to `max`, both included.
 *
 * @example
 * clampNumber(42, 1, 10) // returns 10
 */
export function clampNumber(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}
