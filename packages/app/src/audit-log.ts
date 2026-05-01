// pattern: Functional Core
import { nowMs, msToIso } from "@probe/core";

export interface AuditEntry {
  id: string;
  action: string;
  actor: string;
  ts: number;
  tsIso: string;
}

export interface AuditLog {
  entries: AuditEntry[];
}

/**
 * Creates a new, empty audit log.
 */
export function createAuditLog(): AuditLog {
  return { entries: [] };
}

/**
 * Appends a new entry to the log. The timestamp is captured at call time
 * via nowMs() — callers cannot inject a custom clock. This makes the function
 * straightforward but means tests must rely on real time being close to "now."
 */
export function appendEntry(
  log: AuditLog,
  id: string,
  action: string,
  actor: string,
): AuditLog {
  const ts = nowMs();
  const entry: AuditEntry = {
    id,
    action,
    actor,
    ts,
    tsIso: msToIso(ts),
  };
  return { entries: [...log.entries, entry] };
}

/**
 * Returns all entries for a given actor, sorted by timestamp ascending.
 */
export function entriesForActor(log: AuditLog, actor: string): AuditEntry[] {
  return log.entries
    .filter((e) => e.actor === actor)
    .sort((a, b) => a.ts - b.ts);
}

/**
 * Returns entries that fall within [from, to] inclusive.
 */
export function entriesInRange(
  log: AuditLog,
  from: number,
  to: number,
): AuditEntry[] {
  return log.entries.filter((e) => e.ts >= from && e.ts <= to);
}
