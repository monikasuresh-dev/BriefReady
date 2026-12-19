import vagueTermsData from '../../rules/vague-terms.json';
import { compilePattern, findAll } from '../rules';
import type { Finding, Priority } from '../types';
import { asArray, asRecord, asString, makeFinding, overlapsAny } from './common';
import type { MatchContext, Matcher } from './types';

interface Entry {
  id: string;
  topic: string;
  priority: Priority;
  reason: string;
  question: string;
  pattern: RegExp;
}

function loadEntries(): Entry[] {
  const data = asRecord(vagueTermsData, 'vague-terms.json');
  return asArray(data.entries, 'vague-terms.json entries').map((raw) => {
    const item = asRecord(raw, 'vague-terms.json entry');
    const id = asString(item.id, 'entry.id');
    const term = asString(item.term, `${id}.term`);
    return {
      id,
      topic: asString(item.topic, `${id}.topic`),
      priority: asString(item.priority, `${id}.priority`) as Priority,
      reason: asString(item.reason, `${id}.reason`),
      question: asString(item.question, `${id}.question`),
      pattern: compilePattern(`(?<![\\p{L}\\p{N}])(?:${term})(?![\\p{L}\\p{N}])`, id),
    };
  });
}

const ENTRIES = loadEntries();

const CATEGORY_BY_TOPIC: Record<string, Finding['category']> = {
  style: 'style',
  deadline: 'date',
  budget: 'constraint',
  pages: 'constraint',
  revisions: 'constraint',
  scope: 'decision',
  features: 'feature',
};

export const vagueTerms: Matcher = ({ text, folded, prior }: MatchContext): Finding[] => {
  const findings: Finding[] = [];
  const hasNumericBudget = prior.some(
    (f) => f.topic === 'budget' && f.ruleId !== 'quantity:budget:vague',
  );
  for (const entry of ENTRIES) {
    if (entry.topic === 'budget' && hasNumericBudget) continue;
    for (const span of findAll(entry.pattern, folded)) {
      if (overlapsAny(span.start, span.end, prior)) continue;
      findings.push(
        makeFinding({
          ruleId: `vague:${entry.id}`,
          label: 'Unclear',
          category: CATEGORY_BY_TOPIC[entry.topic] ?? 'style',
          topic: entry.topic,
          priority: entry.priority,
          reason: entry.reason,
          question: entry.question,
          start: span.start,
          end: span.end,
          quote: text.slice(span.start, span.end),
        }),
      );
    }
  }
  return findings;
};
