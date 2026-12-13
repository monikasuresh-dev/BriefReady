import featuresData from '../../rules/features.json';
import negationsData from '../../rules/negations.json';
import { compilePattern, findAll } from '../rules';
import type { Finding, Priority, Span } from '../types';
import { asArray, asRecord, asString, makeFinding, overlapsAny, segmentContaining } from './common';
import type { MatchContext, Matcher } from './types';

interface NegatorRule {
  id: string;
  priority: Priority;
  pattern: RegExp;
}

interface FeatureTarget {
  id: string;
  topic: string;
  priority: Priority;
  pattern: RegExp;
}

const ROOT = asRecord(negationsData, 'negations.json');
const UNKNOWN_REASON = asString(ROOT.unknownReason, 'negations.json unknownReason');
const UNKNOWN_QUESTION = asString(ROOT.unknownQuestion, 'negations.json unknownQuestion');
const FEATURE_REASON = asString(ROOT.featureReason, 'negations.json featureReason');
const FEATURE_QUESTION = asString(ROOT.featureQuestion, 'negations.json featureQuestion');

const NEGATORS: NegatorRule[] = asArray(ROOT.negators, 'negations.json negators').map((raw) => {
  const item = asRecord(raw, 'negator');
  const id = asString(item.id, 'negator.id');
  const patterns = asArray(item.patterns, `${id}.patterns`).map((p) => asString(p, `${id}.pattern`));
  return {
    id,
    priority: asString(item.priority, `${id}.priority`) as Priority,
    pattern: compilePattern(`(?<![\\p{L}\\p{N}])(?:${patterns.join('|')})(?![\\p{L}\\p{N}])`, id),
  };
});

const IGNORE_PATTERN = compilePattern(
  `^(?:${asArray(ROOT.ignorePhrases, 'ignorePhrases')
    .map((p) => asString(p, 'ignorePhrase').replace(/\s+/g, '\\s+'))
    .join('|')})(?![\\p{L}\\p{N}])`,
  'negations-ignore',
);

const TRAILING_PATTERN = compilePattern(
  `^\\s+(?:${asArray(ROOT.trailingTokens, 'trailingTokens')
    .map((t) => asString(t, 'trailingToken'))
    .join('|')})(?![\\p{L}\\p{N}])`,
  'negations-trailing',
);

const FEATURES: FeatureTarget[] = asArray(
  asRecord(featuresData, 'features.json').entries,
  'features.json entries',
).map((raw) => {
  const item = asRecord(raw, 'feature');
  const id = asString(item.id, 'feature.id');
  const patterns = asArray(item.patterns, `${id}.patterns`).map((p) => asString(p, `${id}.pattern`));
  return {
    id,
    topic: asString(item.topic, `${id}.topic`),
    priority: asString(item.priority, `${id}.priority`) as Priority,
    pattern: compilePattern(`(?<![\\p{L}\\p{N}])(?:${patterns.join('|')})(?![\\p{L}\\p{N}])`, `neg-${id}`),
  };
});

const FEATURES_COMBINED = compilePattern(
  `(?<![\\p{L}\\p{N}])(?:${asArray(
    asRecord(featuresData, 'features.json').entries,
    'features.json entries',
  )
    .flatMap((raw) => asArray(asRecord(raw, 'feature').patterns, 'patterns').map((p) => asString(p, 'pattern')))
    .join('|')})(?![\\p{L}\\p{N}])`,
  'neg-features-combined',
);

const CLAUSE_STOP = /[.;,\r\n]|\bbut\b/iu;
const TOKEN_RE = /[\p{L}\p{N}'-]+/gu;

function computeScopeEnd(folded: string, from: number, segEnd: number): number {
  const slice = folded.slice(from, segEnd);
  const stopMatch = CLAUSE_STOP.exec(slice);
  const clauseEnd = stopMatch ? from + stopMatch.index : segEnd;
  const inClause = folded.slice(from, clauseEnd);
  TOKEN_RE.lastIndex = 0;
  let count = 0;
  let lastEnd = from;
  let match: RegExpExecArray | null;
  while ((match = TOKEN_RE.exec(inClause)) !== null) {
    count++;
    lastEnd = from + match.index + match[0].length;
    if (count >= 4) break;
  }
  return count === 0 ? from : lastEnd;
}

function findFeatureInScope(
  folded: string,
  from: number,
  scopeEnd: number,
): { feature: FeatureTarget; start: number; end: number } | undefined {
  const sub = folded.slice(from, scopeEnd);
  FEATURES_COMBINED.lastIndex = 0;
  if (!FEATURES_COMBINED.test(sub)) return undefined;
  let best: { feature: FeatureTarget; start: number; end: number } | undefined;
  for (const feature of FEATURES) {
    for (const span of findAll(feature.pattern, sub)) {
      const start = from + span.start;
      const end = from + span.end;
      if (!best || start < best.start || (start === best.start && end > best.end)) {
        best = { feature, start, end };
      }
    }
  }
  return best;
}

export const negations: Matcher = ({ text, folded, segments }: MatchContext): Finding[] => {
  const rawNegators: { rule: NegatorRule; start: number; end: number }[] = [];
  for (const rule of NEGATORS) {
    for (const span of findAll(rule.pattern, folded)) {
      rawNegators.push({ rule, start: span.start, end: span.end });
    }
  }
  rawNegators.sort((a, b) => a.start - b.start || b.end - a.end);

  const findings: Finding[] = [];
  const claimed: Span[] = [];

  for (const neg of rawNegators) {
    if (overlapsAny(neg.start, neg.end, claimed)) continue;
    IGNORE_PATTERN.lastIndex = 0;
    if (IGNORE_PATTERN.test(folded.slice(neg.start))) continue;

    const seg = segmentContaining(neg, segments);
    const segEnd = seg ? seg.end : folded.length;
    const scopeEnd = computeScopeEnd(folded, neg.end, segEnd);
    if (scopeEnd <= neg.end) continue;

    const hit = findFeatureInScope(folded, neg.end, scopeEnd);
    if (hit) {
      let end = hit.end;
      TRAILING_PATTERN.lastIndex = 0;
      const trailing = TRAILING_PATTERN.exec(folded.slice(end, scopeEnd));
      if (trailing) end += trailing[0].length;
      claimed.push({ start: neg.start, end });
      findings.push(
        makeFinding({
          ruleId: `negation:${hit.feature.id}`,
          label: 'Confirmed',
          category: 'constraint',
          topic: hit.feature.topic,
          polarity: 'exclude',
          value: hit.feature.id,
          priority: hit.feature.priority,
          reason: FEATURE_REASON,
          question: FEATURE_QUESTION,
          start: neg.start,
          end,
          quote: text.slice(neg.start, end),
        }),
      );
    } else {
      const negWord = folded.slice(neg.start, neg.end).trim().toLowerCase();
      if (negWord === 'instead of' || negWord === 'rather than') continue;
      claimed.push({ start: neg.start, end: scopeEnd });
      findings.push(
        makeFinding({
          ruleId: 'negation:unknown',
          label: 'Confirmed',
          category: 'constraint',
          topic: 'features',
          polarity: 'exclude',
          priority: neg.rule.priority,
          reason: UNKNOWN_REASON,
          question: UNKNOWN_QUESTION,
          start: neg.start,
          end: scopeEnd,
          quote: text.slice(neg.start, scopeEnd),
        }),
      );
    }
  }
  return findings;
};
