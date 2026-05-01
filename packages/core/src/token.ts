// pattern: Functional Core
import { nowMs } from "./time-helpers.js";

export interface TokenPayload {
  sub: string;
  iat: number;
  exp: number;
}

const DEFAULT_TTL_MS = 60 * 60 * 1000; // 1 hour

/**
 * Creates a signed-token envelope. Not cryptographically secure — this is
 * a minimal stand-in for an actual JWT library so the test surface is
 * representative without pulling in external deps.
 */
export function createToken(sub: string, ttlMs = DEFAULT_TTL_MS): string {
  const iat = nowMs();
  const exp = iat + ttlMs;
  const payload: TokenPayload = { sub, iat, exp };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  // Fake signature: just a hash stub so the format looks right
  const sig = Buffer.from(`sig:${sub}:${exp}`).toString("base64url");
  return `v1.${encoded}.${sig}`;
}

/**
 * Decodes a token envelope and verifies it has not expired.
 * Returns the payload on success, null on expiry or malformed input.
 */
export function verifyToken(token: string): TokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return null;

  let payload: TokenPayload;
  try {
    payload = JSON.parse(Buffer.from(parts[1], "base64url").toString()) as TokenPayload;
  } catch {
    return null;
  }

  if (nowMs() > payload.exp) return null;
  return payload;
}

/**
 * Returns true if the token's issue time is within the expected window.
 * Used in tests and by audit logic to check clock consistency.
 */
export function isTokenFresh(token: string, windowMs = DEFAULT_TTL_MS): boolean {
  const payload = verifyToken(token);
  if (!payload) return false;
  return nowMs() - payload.iat < windowMs;
}
