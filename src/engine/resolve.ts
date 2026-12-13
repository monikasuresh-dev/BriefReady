import { compareStrings } from './ids';
import type { Finding } from './types';

function overlaps(a: Finding, b: Finding): boolean {
  return a.source === b.source && a.start < b.end && b.start < a.end;
}

// Unclear beats Confirmed; then the longer span wins; then the smaller ruleId (a fixed, locale-free order).
function beats(a: Finding, b: Finding): boolean {
  if (a.label !== b.label) return a.label === 'Unclear';
  const lengthA = a.end - a.start;
  const lengthB = b.end - b.start;
  if (lengthA !== lengthB) return lengthA > lengthB;
  return compareStrings(a.ruleId, b.ruleId) < 0;
}

interface TopicBucket {
  items: Finding[];
  maxEnd: number;
}

/**
 * Step 5 of the pipeline. Two findings about the SAME topic that cover overlapping text are duplicates:
 * only one survives. Tracking `maxEnd` per topic makes non-overlapping runs strictly O(N).
 */
export function resolveOverlaps(findings: Finding[]): Finding[] {
  const buckets = new Map<string, TopicBucket>();
  const missing: Finding[] = [];
  const ordered = findings.filter((f) => f.start >= 0).sort((a, b) => a.start - b.start || b.end - a.end);
  for (const finding of findings) {
    if (finding.start < 0) missing.push(finding);
  }

  for (const candidate of ordered) {
    const bucket = buckets.get(candidate.topic);
    if (!bucket) {
      buckets.set(candidate.topic, { items: [candidate], maxEnd: candidate.end });
      continue;
    }

    // Fast O(1) path when candidate starts at or after every kept span for this topic
    if (candidate.start >= bucket.maxEnd) {
      bucket.items.push(candidate);
      bucket.maxEnd = candidate.end;
      continue;
    }

    const rivals = bucket.items.filter((k) => overlaps(k, candidate));
    if (rivals.length === 0) {
      bucket.items.push(candidate);
      if (candidate.end > bucket.maxEnd) bucket.maxEnd = candidate.end;
      continue;
    }

    if (rivals.every((rival) => beats(candidate, rival))) {
      const rivalSet = new Set(rivals);
      bucket.items = bucket.items.filter((k) => !rivalSet.has(k));
      bucket.items.push(candidate);
      let nextMax = 0;
      for (const item of bucket.items) {
        if (item.end > nextMax) nextMax = item.end;
      }
      bucket.maxEnd = nextMax;
    }
  }

  const kept: Finding[] = [];
  for (const bucket of buckets.values()) {
    for (const f of bucket.items) kept.push(f);
  }
  kept.sort((a, b) => a.start - b.start || b.end - a.end);
  return [...kept, ...missing];
}
