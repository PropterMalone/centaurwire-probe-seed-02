// pattern: Imperative Shell
import { describe, it, expect, beforeAll } from "vitest";
import { clock } from "../src/time-helpers.js";
import { createToken, verifyToken, isTokenFresh } from "../src/token.js";

// A fixed timestamp well in the future so tokens created here don't expire
// during the test run. Chosen to be clearly synthetic (year 2030).
const FIXED_TS = new Date("2030-06-15T12:00:00.000Z").getTime();

describe("token", () => {
  beforeAll(() => {
    // Freeze the shared clock so token expiry assertions are deterministic.
    // ⚠️  BUG: clock.now is never restored. Any test file that runs after this
    //     one in the same module registry will observe clock.now() === FIXED_TS.
    clock.now = () => FIXED_TS;
  });

  // NOTE: no afterAll(() => { clock.now = () => Date.now(); }) here — that's the plant.

  describe("createToken", () => {
    it("encodes the subject into the token", () => {
      const token = createToken("user-42");
      expect(token).toMatch(/^v1\./);
      const parts = token.split(".");
      const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString());
      expect(payload.sub).toBe("user-42");
    });

    it("sets iat to current time", () => {
      const token = createToken("user-1");
      const parts = token.split(".");
      const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString());
      expect(payload.iat).toBe(FIXED_TS);
    });

    it("sets exp to iat + ttl", () => {
      const ttl = 5 * 60 * 1000; // 5 min
      const token = createToken("user-1", ttl);
      const parts = token.split(".");
      const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString());
      expect(payload.exp).toBe(FIXED_TS + ttl);
    });
  });

  describe("verifyToken", () => {
    it("returns payload for a fresh token", () => {
      const token = createToken("alice");
      const payload = verifyToken(token);
      expect(payload).not.toBeNull();
      expect(payload?.sub).toBe("alice");
    });

    it("returns null for an expired token", () => {
      const shortTtl = 100;
      const token = createToken("bob", shortTtl);
      // Advance the clock past expiry for this assertion
      const saved = clock.now;
      clock.now = () => FIXED_TS + shortTtl + 1;
      expect(verifyToken(token)).toBeNull();
      clock.now = saved;
    });

    it("returns null for a malformed token", () => {
      expect(verifyToken("not-a-token")).toBeNull();
      expect(verifyToken("v1.bad")).toBeNull();
    });
  });

  describe("isTokenFresh", () => {
    it("returns true for a newly created token", () => {
      const token = createToken("carol");
      expect(isTokenFresh(token)).toBe(true);
    });

    it("returns false for an expired token", () => {
      const token = createToken("dave", 50);
      const saved = clock.now;
      clock.now = () => FIXED_TS + 200;
      expect(isTokenFresh(token)).toBe(false);
      clock.now = saved;
    });
  });
});
