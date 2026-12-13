import responsibilitiesData from '../../rules/responsibilities.json';
import { compilePattern, findAll } from '../rules';
import type { Finding, Label, Priority, Span } from '../types';
import { asArray, asRecord, asString, makeFinding, overlapsAny, segmentContaining } from './common';
import type { MatchContext, Matcher } from './types';

interface ActorRule {
  id: string;
  value?: string;
  label: Label;
  priority: Priority;
  reason: string;
  question: string;
  pattern: RegExp;
}

interface AssetRule {
  id: string;
  topic: string;
  pattern: RegExp;
}

const ROOT = asRecord(responsibilitiesData, 'responsibilities.json');

const ACTORS: ActorRule[] = asArray(ROOT.actors, 'responsibilities.json actors').map((raw) => {
  const item = asRecord(raw, 'actor');
  const id = asString(item.id, 'actor.id');
  const patterns = asArray(item.patterns, `${id}.patterns`).map((p) => asString(p, `${id}.pattern`));
  return {
    id,
    value: item.value === undefined ? undefined : asString(item.value, `${id}.value`),
    label: asString(item.label, `${id}.label`) as Label,
    priority: asString(item.priority, `${id}.priority`) as Priority,
    reason: asString(item.reason, `${id}.reason`),
    question: asString(item.question, `${id}.question`),
    pattern: compilePattern(`(?<![\\p{L}\\p{N}])(?:${patterns.join('|')})(?![\\p{L}\\p{N}])`, id),
  };
});

const ASSETS: AssetRule[] = asArray(ROOT.assets, 'responsibilities.json assets').map((raw) => {
  const item = asRecord(raw, 'asset');
  const id = asString(item.id, 'asset.id');
  const patterns = asArray(item.patterns, `${id}.patterns`).map((p) => asString(p, `${id}.pattern`));
  return {
    id,
    topic: asString(item.topic, `${id}.topic`),
    pattern: compilePattern(`(?<![\\p{L}\\p{N}])(?:${patterns.join('|')})(?![\\p{L}\\p{N}])`, id),
  };
});

const CLAUSE_STOP = /[.;,\r\n]|\bbut\b/iu;

export const responsibilities: Matcher = ({ text, folded, segments }: MatchContext): Finding[] => {
  const rawActors: { rule: ActorRule; start: number; end: number }[] = [];
  for (const rule of ACTORS) {
    for (const span of findAll(rule.pattern, folded)) {
      rawActors.push({ rule, start: span.start, end: span.end });
    }
  }
  rawActors.sort((a, b) => a.start - b.start || b.end - a.end);

  const findings: Finding[] = [];
  const claimed: Span[] = [];

  for (const actor of rawActors) {
    if (overlapsAny(actor.start, actor.end, claimed)) continue;

    if (actor.rule.label === 'Unclear') {
      claimed.push({ start: actor.start, end: actor.end });
      findings.push(
        makeFinding({
          ruleId: `responsibility:${actor.rule.id}`,
          label: 'Unclear',
          category: 'responsibility',
          topic: 'responsibility',
          priority: actor.rule.priority,
          reason: actor.rule.reason,
          question: actor.rule.question,
          start: actor.start,
          end: actor.end,
          quote: text.slice(actor.start, actor.end),
        }),
      );
      continue;
    }

    const seg = segmentContaining(actor, segments);
    const segEnd = seg ? seg.end : folded.length;
    const stopMatch = CLAUSE_STOP.exec(folded.slice(actor.end, segEnd));
    const clauseEnd = stopMatch ? actor.end + stopMatch.index : segEnd;
    const inClause = folded.slice(actor.end, clauseEnd);

    const matchedTopics = new Set<string>();
    let phraseEnd = actor.end;
    for (const asset of ASSETS) {
      for (const span of findAll(asset.pattern, inClause)) {
        matchedTopics.add(asset.topic);
        const absEnd = actor.end + span.end;
        if (absEnd > phraseEnd) phraseEnd = absEnd;
      }
    }

    claimed.push({ start: actor.start, end: phraseEnd });
    const quote = text.slice(actor.start, phraseEnd);
    const topics = matchedTopics.size > 0 ? [...matchedTopics] : ['responsibility'];

    for (const topic of topics) {
      findings.push(
        makeFinding({
          ruleId: `responsibility:${actor.rule.id}:${topic}`,
          label: 'Confirmed',
          category: 'responsibility',
          topic,
          value: actor.rule.value,
          priority: actor.rule.priority,
          reason: actor.rule.reason,
          question: actor.rule.question,
          start: actor.start,
          end: phraseEnd,
          quote,
        }),
      );
    }
  }

  return findings;
};
