import type { Evidence, Finding, GuardStats, SourceId } from './types';

export const UNVERIFIED_NOTE = 'Its quote could not be verified, so it was not treated as confirmed.';

function evidenceHolds(sources: Record<SourceId, string>, evidence: Evidence): boolean {
  const text: string | undefined = sources[evidence.source];
  if (text === undefined) return false;
  const { start, end, quote } = evidence;
  if (!Number.isInteger(start) || !Number.isInteger(end)) return false;
  if (quote === '' || start < 0 || end <= start || end > text.length) return false;
  return text.slice(start, end) === quote; // case-sensitive, no normalisation (I2)
}

function missingIsWellFormed(finding: Finding): boolean {
  return finding.quote === '' && finding.start === -1 && finding.end === -1 && finding.related.length === 0;
}

function holds(sources: Record<SourceId, string>, finding: Finding): boolean {
  if (finding.label === 'Missing') return missingIsWellFormed(finding);
  const main: Evidence = {
    source: finding.source,
    quote: finding.quote,
    start: finding.start,
    end: finding.end,
  };
  return evidenceHolds(sources, main) && finding.related.every((item) => evidenceHolds(sources, item));
}

/**
 * The independent last step (invariant I2). It re-checks every quote, and the quotes in `related`,
 * against the text they claim to come from. It never trusts an earlier `verified` value.
 * A finding that fails gets verified=false; if it was Confirmed it becomes Unclear. Inputs are not mutated.
 */
export function verifyFindings(
  sources: Record<SourceId, string>,
  findings: Finding[],
): { findings: Finding[]; guard: GuardStats } {
  let verified = 0;
  const checked = findings.map((finding): Finding => {
    if (holds(sources, finding)) {
      verified++;
      return { ...finding, verified: true };
    }
    if (finding.label !== 'Confirmed') return { ...finding, verified: false };
    const reason = finding.reason.includes(UNVERIFIED_NOTE)
      ? finding.reason
      : `${finding.reason} ${UNVERIFIED_NOTE}`;
    return { ...finding, label: 'Unclear', verified: false, reason };
  });
  return {
    findings: checked,
    guard: { total: findings.length, verified, failed: findings.length - verified },
  };
}
