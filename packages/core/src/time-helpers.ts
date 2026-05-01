// pattern: Functional Core

/**
 * Mutable clock object. Tests can replace `clock.now` to control time.
 * Production code always calls `nowMs()` which delegates here.
 *
 * NOTE: This design allows time injection without dependency injection at every
 * call site. The downside is that a test that replaces clock.now and forgets
 * to restore it will leak frozen time to any subsequent test in the same
 * module registry.
 */
export const clock = {
  now: (): number => Date.now(),
};

/**
 * Returns current time in milliseconds via the shared clock.
 */
export function nowMs(): number {
  return clock.now();
}

/**
 * Formats a millisecond timestamp as an ISO 8601 string.
 */
export function msToIso(ms: number): string {
  return new Date(ms).toISOString();
}
