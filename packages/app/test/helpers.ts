// pattern: Functional Core

/**
 * Returns true if `actual` is within `toleranceMs` of `expected`.
 */
export function isWithinMs(
  actual: number,
  expected: number,
  toleranceMs: number,
): boolean {
  return Math.abs(actual - expected) <= toleranceMs;
}
