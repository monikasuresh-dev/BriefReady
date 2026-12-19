import deliverablesData from '../../rules/deliverables.json';
import { compilePattern, findAll } from '../rules';
import type { Finding, Priority } from '../types';
import { asArray, asRecord, asString, hasOrBetween, makeFinding, segmentContaining } from './common';
import type { MatchContext, Matcher } from './types';

interface Entry {
  id: string;
  value: string;
  reason: string;
  question: string;
  priority: Priority;
  pattern: RegExp;
}

function loadEntries(raw: unknown): Entry[] {
  const data = asRecord(raw, 'deliverables.json');
  return asArray(data.entries, 'deliverables.json entries').map((item) => {
    const entry = asRecord(item, 'deliverables.json entry');
    const id = asString(entry.id, 'deliverables.json entry.id');
    const patterns = asArray(entry.patterns, `${id}.patterns`).map((pattern) => asString(pattern, `${id}.pattern`));
    return {
      id,
      value: asString(entry.value, `${id}.value`),
      reason: asString(entry.reason, `${id}.reason`),
      question: asString(entry.question, `${id}.question`),
      priority: asString(entry.priority, `${id}.priority`) as Priority,
      pattern: compilePattern(`(?<![\\p{L}\\p{N}])(?:${patterns.join('|')})(?![\\p{L}\\p{N}])`, id),
    };
  });
}

const ENTRIES = loadEntries(deliverablesData);
const ENTRY_BY_ID = new Map(ENTRIES.map((e) => [e.id, e]));
const ANDROID_THEN_IOS_RE = /(?<![\p{L}\p{N}])(android)(?=\s+(?:and|&|\/)\s+(?:ios|iphone)\s+apps?(?![\p{L}\p{N}]))/giu;
const IOS_THEN_ANDROID_RE = /(?<![\p{L}\p{N}])(ios|iphone)(?=\s+(?:and|&|\/)\s+android\s+apps?(?![\p{L}\p{N}]))/giu;
const ROOT = asRecord(deliverablesData, 'deliverables.json');
const CONFLICT = asRecord(ROOT.conflict, 'deliverables.json conflict');
const NONE_FOUND = asRecord(ROOT.noneFound, 'deliverables.json noneFound');

interface RawMatch {
  entry: Entry;
  start: number;
  end: number;
}

export const deliverables: Matcher = ({ text, folded, segments }: MatchContext): Finding[] => {
  const matches: RawMatch[] = [];
  for (const entry of ENTRIES) {
    for (const span of findAll(entry.pattern, folded)) matches.push({ entry, start: span.start, end: span.end });
  }
  const androidEntry = ENTRY_BY_ID.get('android-app');
  if (androidEntry) {
    for (const span of findAll(ANDROID_THEN_IOS_RE, folded)) {
      if (!matches.some((m) => m.start < span.end && span.start < m.end)) {
        matches.push({ entry: androidEntry, start: span.start, end: span.end });
      }
    }
  }
  const iosEntry = ENTRY_BY_ID.get('ios-app');
  if (iosEntry) {
    for (const span of findAll(IOS_THEN_ANDROID_RE, folded)) {
      if (!matches.some((m) => m.start < span.end && span.start < m.end)) {
        matches.push({ entry: iosEntry, start: span.start, end: span.end });
      }
    }
  }
  matches.sort((a, b) => a.start - b.start);

  if (matches.length === 0) {
    return [
      makeFinding({
        ruleId: 'deliverable:missing',
        label: 'Missing',
        category: 'deliverable',
        topic: 'deliverable',
        priority: 'Blocking',
        reason: asString(NONE_FOUND.reason, 'noneFound.reason'),
        question: asString(NONE_FOUND.question, 'noneFound.question'),
      }),
    ];
  }

  const findings: Finding[] = [];
  const consumed = new Set<number>();
  for (let i = 0; i < matches.length; i++) {
    if (consumed.has(i)) continue;
    const current = matches[i];
    if (!current) continue;
    const segment = segmentContaining(current, segments);
    // Look for a later, different deliverable in the same segment joined by "or".
    let conflictWith: RawMatch | undefined;
    let conflictIndex = -1;
    if (segment) {
      for (let j = i + 1; j < matches.length; j++) {
        const other = matches[j];
        if (!other || other.start >= segment.end) break;
        if (other.entry.id === current.entry.id) continue;
        if (hasOrBetween(folded, current.end, other.start)) {
          conflictWith = other;
          conflictIndex = j;
          break;
        }
      }
    }
    if (conflictWith) {
      consumed.add(conflictIndex);
      findings.push(
        makeFinding({
          ruleId: `deliverable:conflict:${current.entry.id}:${conflictWith.entry.id}`,
          label: 'Unclear',
          category: 'deliverable',
          topic: 'deliverable',
          priority: 'Blocking',
          reason: asString(CONFLICT.reason, 'conflict.reason'),
          question: asString(CONFLICT.question, 'conflict.question'),
          start: current.start,
          end: conflictWith.end,
          quote: text.slice(current.start, conflictWith.end),
        }),
      );
      continue;
    }
    findings.push(
      makeFinding({
        ruleId: `deliverable:${current.entry.id}`,
        label: 'Confirmed',
        category: 'deliverable',
        topic: 'deliverable',
        priority: current.entry.priority,
        reason: current.entry.reason,
        question: current.entry.question,
        value: current.entry.value,
        start: current.start,
        end: current.end,
        quote: text.slice(current.start, current.end),
      }),
    );
  }
  return findings;
};
