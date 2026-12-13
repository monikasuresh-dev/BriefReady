import featuresData from '../../rules/features.json';
import vagueTermsData from '../../rules/vague-terms.json';
import { compilePattern, findAll } from '../rules';
import type { Evidence, Finding, Priority, Span } from '../types';
import { asArray, asRecord, asString, makeFinding, overlapsAny, segmentContaining } from './common';
import type { MatchContext, Matcher } from './types';

interface FeatureEntry {
  id: string;
  kind: 'feature' | 'platform';
  label: string;
  topic: string;
  complex: boolean;
  priority: Priority;
  reason: string;
  question: string;
  pattern: RegExp;
}

const ROOT = asRecord(featuresData, 'features.json');

const ENTRIES: FeatureEntry[] = asArray(ROOT.entries, 'features.json entries').map((raw) => {
  const item = asRecord(raw, 'feature entry');
  const id = asString(item.id, 'feature.id');
  const patterns = asArray(item.patterns, `${id}.patterns`).map((p) => asString(p, `${id}.pattern`));
  return {
    id,
    kind: asString(item.kind, `${id}.kind`) as 'feature' | 'platform',
    label: asString(item.label, `${id}.label`),
    topic: asString(item.topic, `${id}.topic`),
    complex: Boolean(item.complex),
    priority: asString(item.priority, `${id}.priority`) as Priority,
    reason: asString(item.reason, `${id}.reason`),
    question: asString(item.question, `${id}.question`),
    pattern: compilePattern(`(?<![\\p{L}\\p{N}])(?:${patterns.join('|')})(?![\\p{L}\\p{N}])`, id),
  };
});

const COMPLEX_IDS = new Set(ENTRIES.filter((e) => e.complex).map((e) => e.id));

export function isComplexFeature(featureId: string | undefined): boolean {
  return featureId !== undefined && COMPLEX_IDS.has(featureId);
}

const OBL = asRecord(ROOT.obligationCues, 'features.json obligationCues');
const OBL_ID = asString(OBL.id, 'obligationCues.id');
const OBL_PRIORITY = asString(OBL.priority, 'obligationCues.priority') as Priority;
const OBL_REASON = asString(OBL.reason, 'obligationCues.reason');
const OBL_QUESTION = asString(OBL.question, 'obligationCues.question');
const OBL_CUES = asArray(OBL.cues, 'obligationCues.cues').map((c) => asString(c, 'cue').replace(/\s+/g, '\\s+'));
const OBL_VERBS = asArray(OBL.verbs, 'obligationCues.verbs').map((v) => asString(v, 'verb'));
const OBL_PATTERN = compilePattern(
  `(?<![\\p{L}\\p{N}])(?:${OBL_CUES.join('|')})\\s+(?:${OBL_VERBS.join('|')})(?![\\p{L}\\p{N}])`,
  'obligation-cues',
);
const VAGUE_COMBINED = compilePattern(
  `(?<![\\p{L}\\p{N}])(?:${asArray(
    asRecord(vagueTermsData, 'vague-terms.json').entries,
    'vague-terms.json entries',
  )
    .map((raw) => {
      const item = asRecord(raw, 'vague entry');
      return asString(item.term, 'vague.term');
    })
    .join('|')})(?![\\p{L}\\p{N}])`,
  'obl-vague-combined',
);
const CLAUSE_STOP = /[.;,\r\n]|\bbut\b/iu;

// Ignore mobile email signatures such as "Sent from my iPhone" or "Get Outlook for iOS".
function isEmailSignature(folded: string, span: Span): boolean {
  const before = folded.slice(Math.max(0, span.start - 28), span.start);
  return /(?:sent\s+from\s+(?:my\s+)?|get\s+outlook\s+for\s+)$/i.test(before);
}

export const features: Matcher = ({ text, folded, segments, prior }: MatchContext): Finding[] => {
  const reserved: Span[] = prior.filter((f) => f.polarity === 'exclude' && f.start >= 0);

  const rawMatches: { entry: FeatureEntry; start: number; end: number }[] = [];
  for (const entry of ENTRIES) {
    for (const span of findAll(entry.pattern, folded)) {
      if (overlapsAny(span.start, span.end, reserved)) continue;
      if (entry.kind === 'platform' && isEmailSignature(folded, span)) continue;
      rawMatches.push({ entry, start: span.start, end: span.end });
    }
  }
  rawMatches.sort((a, b) => a.start - b.start || b.end - a.end);

  const claimed: Span[] = [];
  const byId = new Map<string, { entry: FeatureEntry; first: Span; related: Evidence[] }>();

  for (const match of rawMatches) {
    if (overlapsAny(match.start, match.end, claimed)) continue;
    claimed.push({ start: match.start, end: match.end });
    const existing = byId.get(match.entry.id);
    if (!existing) {
      byId.set(match.entry.id, { entry: match.entry, first: { start: match.start, end: match.end }, related: [] });
    } else {
      existing.related.push({
        source: 'original',
        quote: text.slice(match.start, match.end),
        start: match.start,
        end: match.end,
      });
    }
  }

  const findings: Finding[] = [];
  for (const { entry, first, related } of byId.values()) {
    findings.push(
      makeFinding({
        ruleId: `${entry.kind}:${entry.id}`,
        label: 'Confirmed',
        category: entry.kind === 'platform' ? 'constraint' : 'feature',
        topic: entry.topic,
        value: entry.kind === 'platform' ? entry.label : entry.id,
        priority: entry.priority,
        reason: entry.reason,
        question: entry.question,
        start: first.start,
        end: first.end,
        quote: text.slice(first.start, first.end),
        related,
      }),
    );
  }

  for (const cueSpan of findAll(OBL_PATTERN, folded)) {
    const seg = segmentContaining(cueSpan, segments);
    const segEnd = seg ? seg.end : folded.length;
    const stopMatch = CLAUSE_STOP.exec(folded.slice(cueSpan.end, segEnd));
    let phraseEnd = stopMatch ? cueSpan.end + stopMatch.index : segEnd;
    for (const c of claimed) {
      if (c.start > cueSpan.end && c.start < phraseEnd) {
        const beforeClaim = folded.slice(cueSpan.end, c.start);
        const andMatch = /\s+\band\b\s*$/iu.exec(beforeClaim);
        if (andMatch) phraseEnd = cueSpan.end + andMatch.index;
      }
    }
    while (phraseEnd > cueSpan.end && /\s/.test(folded.charAt(phraseEnd - 1))) phraseEnd--;
    if (phraseEnd <= cueSpan.end) continue;
    if (
      overlapsAny(cueSpan.start, phraseEnd, reserved) ||
      overlapsAny(cueSpan.start, phraseEnd, claimed) ||
      overlapsAny(cueSpan.start, phraseEnd, prior)
    ) {
      continue;
    }
    const tail = folded.slice(cueSpan.end, phraseEnd);
    VAGUE_COMBINED.lastIndex = 0;
    if (VAGUE_COMBINED.test(tail)) continue;
    const quote = text.slice(cueSpan.start, phraseEnd);
    findings.push(
      makeFinding({
        ruleId: OBL_ID,
        label: 'Unclear',
        category: 'feature',
        topic: 'features',
        priority: OBL_PRIORITY,
        reason: OBL_REASON,
        question: OBL_QUESTION.replace('{quote}', quote),
        start: cueSpan.start,
        end: phraseEnd,
        quote,
      }),
    );
  }

  return findings;
};
