import hedgesData from '../../rules/hedges.json';
import { compilePattern, findAll } from '../rules';
import type { Category, Finding, Priority } from '../types';
import { asArray, asRecord, asString, makeFinding, segmentContaining } from './common';
import type { MatchContext, Matcher } from './types';

interface HedgeRule {
  id: string;
  priority: Priority;
  question: string;
  pattern: RegExp;
}

const ROOT = asRecord(hedgesData, 'hedges.json');

const HEDGES: HedgeRule[] = asArray(ROOT.entries, 'hedges.json entries').map((raw) => {
  const item = asRecord(raw, 'hedge entry');
  const id = asString(item.id, 'hedge.id');
  const patterns = asArray(item.patterns, `${id}.patterns`).map((p) => asString(p, `${id}.pattern`));
  return {
    id,
    priority: asString(item.priority, `${id}.priority`) as Priority,
    question: asString(item.question, `${id}.question`),
    pattern: compilePattern(`(?<![\\p{L}\\p{N}])(?:${patterns.join('|')})(?![\\p{L}\\p{N}])`, id),
  };
});

const DOWNGRADE_CATEGORIES = new Set<Category>(['feature', 'deliverable', 'constraint', 'date']);

export const hedges: Matcher = ({ text, folded, segments, prior }: MatchContext): Finding[] => {
  const hedgeHits: { rule: HedgeRule; start: number; end: number }[] = [];
  for (const rule of HEDGES) {
    for (const span of findAll(rule.pattern, folded)) {
      hedgeHits.push({ rule, start: span.start, end: span.end });
    }
  }
  if (hedgeHits.length === 0) return [];
  hedgeHits.sort((a, b) => a.start - b.start || b.end - a.end);

  const downgraded: Finding[] = [];
  for (const finding of prior) {
    if (finding.label !== 'Confirmed' || finding.start < 0) continue;
    if (!DOWNGRADE_CATEGORIES.has(finding.category)) continue;

    const seg = segmentContaining(finding, segments);
    if (!seg) continue;

    const hedge = hedgeHits.find((h) => seg.start <= h.start && h.end <= seg.end);
    if (!hedge) continue;

    const hedgeQuote = text.slice(hedge.start, hedge.end);
    downgraded.push(
      makeFinding({
        ruleId: finding.ruleId,
        label: 'Unclear',
        category: finding.category,
        topic: finding.topic,
        polarity: finding.polarity,
        value: finding.value,
        priority: finding.priority,
        reason: `${finding.reason} Hedged with “${hedgeQuote}”.`,
        question: finding.question ?? hedge.rule.question,
        start: finding.start,
        end: finding.end,
        quote: finding.quote,
        related: [
          ...finding.related,
          { source: 'original', quote: hedgeQuote, start: hedge.start, end: hedge.end },
        ],
      }),
    );
  }

  return downgraded;
};
