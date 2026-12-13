import type { Finding } from './types';

// Deterministic ids (I3): they come from the rule id and the offset, never from a counter or a clock.
export function findingId(ruleId: string, start: number): string {
  return `${ruleId}@${start}`;
}

export function missingId(topic: string): string {
  return `missing:${topic}`;
}

/** Plain code-unit string comparison. Never localeCompare (it depends on the machine's locale). */
export function compareStrings(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/** Sort order for findings: by start with Missing last, then ruleId, then id. */
export function compareFindings(a: Finding, b: Finding): number {
  const aMissing = a.start < 0;
  const bMissing = b.start < 0;
  if (aMissing !== bMissing) return aMissing ? 1 : -1;
  if (a.start !== b.start) return a.start - b.start;
  return compareStrings(a.ruleId, b.ruleId) || compareStrings(a.id, b.id);
}
