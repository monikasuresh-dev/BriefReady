import subjectsData from '../../rules/subjects.json';
import { asArray, asRecord, asString } from '../matchers/common';
import type { Evidence, Finding } from '../types';
import { parseAmount, parseDateLike, parseDuration, parseNumber } from './normalise';
import type { NormalisedValue, ValueType } from './normalise';

interface SubjectRule {
  id: string;
  topic: string;
  type: ValueType;
  label: string;
  synonyms: Record<string, string>;
}

const ROOT = asRecord(subjectsData, 'subjects.json');
const SUBJECT_RULES: SubjectRule[] = asArray(ROOT.subjects, 'subjects').map((raw) => {
  const rec = asRecord(raw, 'subject');
  const id = asString(rec.id, 'subject.id');
  const synRec = asRecord(rec.synonyms ?? {}, `${id}.synonyms`);
  const synonyms: Record<string, string> = {};
  for (const [k, v] of Object.entries(synRec)) {
    synonyms[k.toLowerCase()] = asString(v, `${id}.synonym`);
  }
  return {
    id,
    topic: asString(rec.topic, `${id}.topic`),
    type: asString(rec.type, `${id}.type`) as ValueType,
    label: asString(rec.label, `${id}.label`),
    synonyms,
  };
});

const BY_TOPIC = new Map(SUBJECT_RULES.map((s) => [s.topic, s]));

export interface SubjectValue {
  subject: string;
  type: ValueType;
  value: NormalisedValue;
  polarity: Finding['polarity'];
  label: string;
  evidence: Evidence;
}

function normaliseFindingValue(rule: SubjectRule, finding: Finding): NormalisedValue | undefined {
  const raw = finding.value ?? finding.quote;
  switch (rule.type) {
    case 'number': {
      const n = parseNumber(raw);
      return n !== undefined ? { type: 'number', value: n } : undefined;
    }
    case 'duration':
      return parseDuration(finding.quote) ?? parseDuration(raw);
    case 'amount':
      return parseAmount(raw);
    case 'date':
      return parseDateLike(raw);
    case 'enum': {
      const lower = raw.trim().toLowerCase();
      return { type: 'enum', value: rule.synonyms[lower] ?? lower };
    }
    case 'boolean':
      return { type: 'boolean', value: finding.polarity === 'include' };
    default: {
      const _exhaustive: never = rule.type;
      return _exhaustive;
    }
  }
}

export function extractSubjects(findings: readonly Finding[]): {
  subjects: SubjectValue[];
  openTopics: string[];
} {
  const subjects: SubjectValue[] = [];
  const openSet = new Set<string>();

  for (const f of findings) {
    if (f.label === 'Unclear' || f.label === 'Missing') {
      const key = f.topic === 'features' && f.value ? `features:${f.value}` : f.topic;
      openSet.add(key);
      continue;
    }
    if (f.label !== 'Confirmed' || !f.verified || f.start < 0) continue;

    const evidence: Evidence = { source: f.source, quote: f.quote, start: f.start, end: f.end };
    if (f.topic === 'features' && (f.value || f.polarity === 'exclude')) {
      const featureKey = f.value ?? f.quote.toLowerCase();
      subjects.push({
        subject: `features:${featureKey}`,
        type: 'boolean',
        value: { type: 'boolean', value: f.polarity === 'include' },
        polarity: f.polarity,
        label: f.value ?? f.quote,
        evidence,
      });
      continue;
    }

    const rule = BY_TOPIC.get(f.topic);
    if (!rule) continue;
    const val = normaliseFindingValue(rule, f);
    if (!val) continue;

    subjects.push({
      subject: rule.id,
      type: rule.type,
      value: val,
      polarity: f.polarity,
      label: rule.label,
      evidence,
    });
  }

  return { subjects, openTopics: [...openSet] };
}
