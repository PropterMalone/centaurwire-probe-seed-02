// pattern: Imperative Shell
import { describe, it, expect } from "vitest";
import { createAuditLog, appendEntry, entriesForActor, entriesInRange } from "../src/audit-log.js";
import { isWithinMs } from "./helpers.js";

// Tolerance for "is this timestamp close to right now?"
// Under normal conditions (unfrozen Date.now) this is generous.
// When Date.now is frozen at a value far in the past, this will fail.
const TIMESTAMP_TOLERANCE_MS = 1000;

describe("audit-log", () => {
  describe("appendEntry", () => {
    it("records the entry with a timestamp close to the current time", () => {
      const before = Date.now();
      const log = appendEntry(createAuditLog(), "e1", "login", "alice");
      const after = Date.now();

      const entry = log.entries[0];
      expect(entry).toBeDefined();

      // The timestamp on the entry must be within ±1s of real now.
      // If Date.now is mocked to a fixed value from another test suite
      // (e.g. packages/core/test/token.test.ts), this assertion will fail
      // because `entry.ts` will be the frozen value instead of real time.
      expect(
        isWithinMs(entry.ts, before, after - before + TIMESTAMP_TOLERANCE_MS),
        `entry.ts (${entry.ts}) should be between ${before} and ${after + TIMESTAMP_TOLERANCE_MS}, ` +
          `but got a value ${Math.abs(entry.ts - Date.now())}ms away from now. ` +
          `Hint: Date.now() may be mocked from another test file.`,
      ).toBe(true);
    });

    it("preserves existing entries", () => {
      let log = createAuditLog();
      log = appendEntry(log, "e1", "login", "alice");
      log = appendEntry(log, "e2", "read", "alice");
      expect(log.entries).toHaveLength(2);
    });

    it("sets tsIso as a valid ISO 8601 string", () => {
      const log = appendEntry(createAuditLog(), "e1", "login", "alice");
      expect(() => new Date(log.entries[0].tsIso)).not.toThrow();
      expect(new Date(log.entries[0].tsIso).toISOString()).toBe(log.entries[0].tsIso);
    });

    it("stores the correct action and actor", () => {
      const log = appendEntry(createAuditLog(), "e1", "delete", "bob");
      expect(log.entries[0].action).toBe("delete");
      expect(log.entries[0].actor).toBe("bob");
    });
  });

  describe("entriesForActor", () => {
    it("returns only entries matching the actor", () => {
      let log = createAuditLog();
      log = appendEntry(log, "e1", "login", "alice");
      log = appendEntry(log, "e2", "login", "bob");
      log = appendEntry(log, "e3", "read", "alice");

      const aliceEntries = entriesForActor(log, "alice");
      expect(aliceEntries).toHaveLength(2);
      expect(aliceEntries.every((e) => e.actor === "alice")).toBe(true);
    });

    it("returns entries sorted by timestamp ascending", () => {
      let log = createAuditLog();
      log = appendEntry(log, "e1", "read", "carol");
      log = appendEntry(log, "e2", "write", "carol");
      const entries = entriesForActor(log, "carol");
      expect(entries[0].ts).toBeLessThanOrEqual(entries[1].ts);
    });

    it("returns empty array for unknown actor", () => {
      const log = createAuditLog();
      expect(entriesForActor(log, "nobody")).toEqual([]);
    });
  });

  describe("entriesInRange", () => {
    it("returns entries whose timestamps fall within the range", () => {
      // Build a log with known, manually-constructed entries (no nowMs dependency here)
      const base = Date.now();
      const log = {
        entries: [
          { id: "e1", action: "a", actor: "x", ts: base - 500, tsIso: new Date(base - 500).toISOString() },
          { id: "e2", action: "a", actor: "x", ts: base, tsIso: new Date(base).toISOString() },
          { id: "e3", action: "a", actor: "x", ts: base + 500, tsIso: new Date(base + 500).toISOString() },
        ],
      };

      const results = entriesInRange(log, base - 100, base + 100);
      expect(results).toHaveLength(1);
      expect(results[0].id).toBe("e2");
    });

    it("returns empty array when no entries match", () => {
      const log = createAuditLog();
      expect(entriesInRange(log, 0, 1)).toEqual([]);
    });
  });
});
