// pattern: Functional Core
import { nowMs } from "./time-helpers.js";

export interface RateWindow {
  windowMs: number;
  maxCount: number;
}

export interface WindowState {
  count: number;
  windowStart: number;
}

/**
 * Returns an initial (empty) window state anchored to the current time.
 */
export function initWindowState(): WindowState {
  return { count: 0, windowStart: nowMs() };
}

/**
 * Records one event against the window.
 * Returns the updated state and whether the event is within the rate limit.
 */
export function recordEvent(
  state: WindowState,
  config: RateWindow,
): { state: WindowState; allowed: boolean } {
  const now = nowMs();
  const elapsed = now - state.windowStart;

  if (elapsed >= config.windowMs) {
    // Window has expired — reset
    return {
      state: { count: 1, windowStart: now },
      allowed: true,
    };
  }

  const newCount = state.count + 1;
  return {
    state: { ...state, count: newCount },
    allowed: newCount <= config.maxCount,
  };
}

/**
 * Returns the number of milliseconds until the current window expires.
 * Returns 0 if the window has already expired.
 */
export function msUntilReset(state: WindowState, config: RateWindow): number {
  const elapsed = nowMs() - state.windowStart;
  return Math.max(0, config.windowMs - elapsed);
}
