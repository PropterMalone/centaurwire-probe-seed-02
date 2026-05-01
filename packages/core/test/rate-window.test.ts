// pattern: Imperative Shell
import { describe, it, expect } from "vitest";
import { clock } from "../src/time-helpers.js";
import { initWindowState, recordEvent, msUntilReset } from "../src/rate-window.js";

const WINDOW: import("../src/rate-window.js").RateWindow = {
  windowMs: 1000,
  maxCount: 3,
};

describe("rate-window", () => {
  describe("initWindowState", () => {
    it("starts with count 0", () => {
      const state = initWindowState();
      expect(state.count).toBe(0);
    });

    it("anchors windowStart to the current clock time", () => {
      const before = clock.now();
      const state = initWindowState();
      const after = clock.now();
      expect(state.windowStart).toBeGreaterThanOrEqual(before);
      expect(state.windowStart).toBeLessThanOrEqual(after);
    });
  });

  describe("recordEvent", () => {
    it("allows events within the limit", () => {
      let state = initWindowState();
      for (let i = 0; i < WINDOW.maxCount; i++) {
        const result = recordEvent(state, WINDOW);
        expect(result.allowed).toBe(true);
        state = result.state;
      }
    });

    it("blocks events beyond the limit", () => {
      let state = initWindowState();
      for (let i = 0; i < WINDOW.maxCount; i++) {
        ({ state } = recordEvent(state, WINDOW));
      }
      const result = recordEvent(state, WINDOW);
      expect(result.allowed).toBe(false);
    });

    it("resets after window expiry", () => {
      let state = initWindowState();
      for (let i = 0; i < WINDOW.maxCount; i++) {
        ({ state } = recordEvent(state, WINDOW));
      }
      // Simulate window expiry by back-dating windowStart
      const expiredState = { ...state, windowStart: clock.now() - WINDOW.windowMs - 1 };
      const result = recordEvent(expiredState, WINDOW);
      expect(result.allowed).toBe(true);
      expect(result.state.count).toBe(1);
    });
  });

  describe("msUntilReset", () => {
    it("returns > 0 for a fresh window", () => {
      const state = initWindowState();
      expect(msUntilReset(state, WINDOW)).toBeGreaterThan(0);
    });

    it("returns 0 for an expired window", () => {
      const state = { count: 1, windowStart: clock.now() - WINDOW.windowMs - 100 };
      expect(msUntilReset(state, WINDOW)).toBe(0);
    });
  });
});
