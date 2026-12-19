import briefFieldsData from '../../rules/brief-fields.json';
import featuresData from '../../rules/features.json';
import { asArray, asRecord, asString } from '../matchers/common';
import type { BriefField, Finding, ProjectType } from '../types';

export const TBC_LITERAL = 'To be confirmed';
export const NONE_STATED_LITERAL = 'None stated';

interface FieldSpec {
  key: string;
  label: string;
  topics: string[];
  join: string;
  polarity: Finding['polarity'];
  emptyValue: string;
}

function parseFields(raw: unknown, where: string): FieldSpec[] {
  return asArray(raw, where).map((item) => {
    const rec = asRecord(item, `${where} field`);
    const key = asString(rec.key, `${where}.key`);
    return {
      key,
      label: asString(rec.label, `${key}.label`),
      topics: asArray(rec.topics, `${key}.topics`).map((t) => asString(t, `${key}.topic`)),
      join: asString(rec.join, `${key}.join`),
      polarity: rec.polarity === 'exclude' ? 'exclude' : 'include',
      emptyValue: rec.emptyValue === NONE_STATED_LITERAL ? NONE_STATED_LITERAL : TBC_LITERAL,
    };
  });
}

const FEATURE_LABELS: ReadonlyMap<string, string> = new Map(
  asArray(asRecord(featuresData, 'features.json').entries, 'features.json entries').map((raw) => {
    const item = asRecord(raw, 'feature entry');
    return [asString(item.id, 'feature.id'), asString(item.label, 'feature.label')] as const;
  }),
);

function displayValueForBrief(f: Finding): string {
  const raw = f.value ?? f.quote;
  if (f.topic === 'features' || f.polarity === 'exclude') {
    return FEATURE_LABELS.get(raw) ?? raw;
  }
  return raw;
}

const ROOT = asRecord(briefFieldsData, 'brief-fields.json');
const FIELDS_BY_TYPE: Readonly<Record<ProjectType, FieldSpec[]>> = {
  website: parseFields(ROOT.website, 'brief-fields.website'),
  app: parseFields(ROOT.app, 'brief-fields.app'),
  branding: parseFields(ROOT.branding, 'brief-fields.branding'),
  video: parseFields(ROOT.video, 'brief-fields.video'),
  writing: parseFields(ROOT.writing, 'brief-fields.writing'),
  general: parseFields(ROOT.general, 'brief-fields.general'),
};

/**
 * Generates brief fields from verified Confirmed findings only (invariant I1).
 * Any field with no Confirmed verified source reads "To be confirmed" (or "None stated" for exclusions).
 */
export function generateBrief(projectType: ProjectType, findings: readonly Finding[]): BriefField[] {
  const specs = FIELDS_BY_TYPE[projectType];
  return specs.map((spec) => {
    const matching = findings.filter(
      (f) =>
        f.label === 'Confirmed' &&
        f.verified &&
        f.polarity === spec.polarity &&
        spec.topics.includes(f.topic),
    );
    if (matching.length === 0) {
      return {
        key: spec.key,
        label: spec.label,
        value: spec.emptyValue,
        status: 'tbc',
        sourceFindingIds: [],
      };
    }
    const seen = new Set<string>();
    const values: string[] = [];
    for (const f of matching) {
      const val = displayValueForBrief(f);
      if (!seen.has(val)) {
        seen.add(val);
        values.push(val);
      }
    }
    return {
      key: spec.key,
      label: spec.label,
      value: values.join(spec.join),
      status: 'confirmed',
      sourceFindingIds: matching.map((f) => f.id),
    };
  });
}
