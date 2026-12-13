import templatesData from '../../rules/question-templates.json';
import { compilePattern, findAll } from '../rules';
import type { Evidence, Finding, Priority } from '../types';
import { asArray, asRecord, asString, makeFinding } from './common';
import { isComplexFeature } from './features';
import type { MatchContext, Matcher } from './types';

const ROOT = asRecord(templatesData, 'question-templates.json');
const SIMPLE_CFG = asRecord(ROOT.simpleComplex, 'simpleComplex');
const EXCLUDE_CFG = asRecord(ROOT.excludeInclude, 'excludeInclude');
const VALUES_CFG = asRecord(ROOT.conflictingValues, 'conflictingValues');

const SCOPE_PATTERN = compilePattern(
  `(?<![\\p{L}\\p{N}])(?:${asArray(SIMPLE_CFG.scopePatterns, 'scopePatterns')
    .map((p) => asString(p, 'scopePattern'))
    .join('|')})(?![\\p{L}\\p{N}])`,
  'conflict-simple-scope',
);
const MIN_COMPLEX = Number(SIMPLE_CFG.minComplexFeatures ?? 3);

const SINGLE_VALUED_TOPICS = new Set([
  'pages',
  'deadline',
  'budget',
  'revisions',
  'word-count',
  'video-length',
]);

function effectiveConfirmed(prior: readonly Finding[]): Finding[] {
  const unclear = prior.filter((f) => f.label === 'Unclear' && f.start >= 0);
  return prior.filter((f) => {
    if (f.label !== 'Confirmed' || f.start < 0) return false;
    return !unclear.some(
      (u) => u.topic === f.topic && u.source === f.source && u.start < f.end && f.start < u.end,
    );
  });
}

function toEvidence(f: Finding): Evidence {
  return { source: f.source, quote: f.quote, start: f.start, end: f.end };
}

function downgrade(f: Finding, reason: string): Finding {
  return makeFinding({
    ruleId: f.ruleId,
    label: 'Unclear',
    category: f.category,
    topic: f.topic,
    polarity: f.polarity,
    value: f.value,
    priority: 'Blocking',
    reason,
    question: f.question,
    start: f.start,
    end: f.end,
    quote: f.quote,
    related: f.related,
  });
}

function subjectKey(f: Finding): string | undefined {
  if (f.topic === 'features') return f.value ? `features:${f.value}` : undefined;
  return f.topic;
}

export const conflicts: Matcher = ({ text, folded, prior }: MatchContext): Finding[] => {
  const confirmed = effectiveConfirmed(prior);
  const out: Finding[] = [];

  // (a) Simple/basic/small/minimal/lightweight alongside 3+ complex features.
  const complexFeatures = confirmed.filter(
    (f) => f.topic === 'features' && f.polarity === 'include' && isComplexFeature(f.value),
  );
  if (complexFeatures.length >= MIN_COMPLEX) {
    const related = complexFeatures.slice(0, 3).map(toEvidence);
    for (const span of findAll(SCOPE_PATTERN, folded)) {
      out.push(
        makeFinding({
          ruleId: 'conflict:simple-complex',
          label: 'Unclear',
          category: 'decision',
          topic: 'scope',
          priority: asString(SIMPLE_CFG.priority, 'simpleComplex.priority') as Priority,
          reason: asString(SIMPLE_CFG.reason, 'simpleComplex.reason'),
          question: asString(SIMPLE_CFG.question, 'simpleComplex.question'),
          start: span.start,
          end: span.end,
          quote: text.slice(span.start, span.end),
          related,
        }),
      );
    }
  }

  // (b) Confirmed exclusion vs Confirmed inclusion of the same subject.
  const bySubject = new Map<string, Finding[]>();
  for (const f of confirmed) {
    const key = subjectKey(f);
    if (!key) continue;
    const list = bySubject.get(key) ?? [];
    list.push(f);
    bySubject.set(key, list);
  }

  for (const [key, group] of bySubject.entries()) {
    const inc = group.find((f) => f.polarity === 'include');
    const exc = group.find((f) => f.polarity === 'exclude');
    if (inc && exc) {
      const reason = asString(EXCLUDE_CFG.reason, 'excludeInclude.reason')
        .replace('{include}', inc.quote)
        .replace('{exclude}', exc.quote);
      const question = asString(EXCLUDE_CFG.question, 'excludeInclude.question')
        .replace('{include}', inc.quote)
        .replace('{exclude}', exc.quote);
      out.push(
        makeFinding({
          ruleId: `conflict:exclude-include:${key}`,
          label: 'Unclear',
          category: 'decision',
          topic: 'scope',
          priority: asString(EXCLUDE_CFG.priority, 'excludeInclude.priority') as Priority,
          reason,
          question,
          start: inc.start,
          end: inc.end,
          quote: inc.quote,
          related: [toEvidence(exc)],
        }),
        downgrade(inc, reason),
        downgrade(exc, reason),
      );
    }
  }

  // (c) Two different Confirmed values for one single-valued subject.
  for (const [key, group] of bySubject.entries()) {
    if (!SINGLE_VALUED_TOPICS.has(key)) continue;
    const includes = group.filter((f) => f.polarity === 'include' && f.value !== undefined);
    const first = includes[0];
    if (!first) continue;
    const second = includes.find((f) => f.value !== first.value);
    if (!second) continue;

    const reason = asString(VALUES_CFG.reason, 'conflictingValues.reason')
      .replace('{topic}', key)
      .replace('{first}', first.quote)
      .replace('{second}', second.quote);
    const question = asString(VALUES_CFG.question, 'conflictingValues.question')
      .replace('{topic}', key)
      .replace('{first}', first.quote)
      .replace('{second}', second.quote);

    out.push(
      makeFinding({
        ruleId: `conflict:values:${key}`,
        label: 'Unclear',
        category: 'decision',
        topic: 'scope',
        priority: asString(VALUES_CFG.priority, 'conflictingValues.priority') as Priority,
        reason,
        question,
        start: first.start,
        end: first.end,
        quote: first.quote,
        related: [toEvidence(second)],
      }),
      downgrade(first, reason),
      downgrade(second, reason),
    );
  }

  return out;
};
