import featuresData from '../../rules/features.json';
import { findingId } from '../ids';
import { asArray, asRecord, asString } from '../matchers/common';
import type { Finding } from '../types';
import type { ChangeItem } from './diff';
import type { LockedVersion, VersionHistoryEntry } from './lock';

const FEATURE_LABELS: ReadonlyMap<string, string> = new Map(
  asArray(asRecord(featuresData, 'features.json').entries, 'features.json entries').map((raw) => {
    const item = asRecord(raw, 'feature entry');
    return [asString(item.id, 'feature.id'), asString(item.label, 'feature.label')] as const;
  }),
);

function prettyFeatureName(subjectOrQuote: string, fallbackQuote: string): string {
  const key = subjectOrQuote.startsWith('features:') ? subjectOrQuote.slice('features:'.length) : subjectOrQuote;
  return FEATURE_LABELS.get(key) ?? fallbackQuote;
}

export function acceptChanges(
  locked: LockedVersion,
  acceptedItems: readonly ChangeItem[],
  laterMessage: string,
  source: `later:${number}`,
  lockedAt: string,
  /** The number for the new version. Defaults to one more than `locked`; pass the latest saved version + 1 so numbers never repeat. */
  nextVersion: number = locked.version + 1,
): LockedVersion {
  if (acceptedItems.length === 0) return locked;

  const subjectMap = new Map(locked.subjects.map((s) => [s.subject, s]));
  const historyEntries: VersionHistoryEntry[] = [];
  const addedFindings: Finding[] = [];

  for (const item of acceptedItems) {
    if (item.subjectValue) {
      subjectMap.set(item.subject, item.subjectValue);
    }
    historyEntries.push({
      changeId: item.id,
      from: item.locked?.evidence.quote ?? 'Not stated',
      to: item.later.evidence.quote,
      decision: 'accept',
      quotes: [
        ...(item.locked ? [item.locked.evidence.quote] : []),
        item.later.evidence.quote,
      ],
    });
    const topic = item.subject.startsWith('features:') ? 'features' : item.subject;
    const polarity = item.subjectValue?.polarity ?? 'include';
    addedFindings.push({
      id: findingId(`scope:${item.subject}`, item.later.evidence.start),
      label: 'Confirmed',
      category: topic === 'features' ? 'feature' : topic === 'deadline' ? 'date' : 'constraint',
      topic,
      polarity,
      value: item.subject.startsWith('features:') ? item.subject.slice('features:'.length) : item.later.evidence.quote,
      quote: item.later.evidence.quote,
      start: item.later.evidence.start,
      end: item.later.evidence.end,
      source: item.later.evidence.source,
      related: [],
      reason: `Accepted in Version ${nextVersion}.`,
      priority: 'Important',
      ruleId: `scope:${item.subject}`,
      verified: true,
    });
  }

  const nextBrief = locked.brief.map((field) => {
    if (field.key === 'features') {
      const featureUpdates = acceptedItems.filter((i) => i.subject.startsWith('features:') || i.subject === 'features');
      if (featureUpdates.length === 0) return field;
      const existingList =
        field.status === 'confirmed'
          ? field.value.split(',').map((s) => s.trim()).filter(Boolean)
          : [];
      const set = new Set(existingList);
      for (const item of featureUpdates) {
        const display = prettyFeatureName(item.subject, item.later.evidence.quote);
        if (item.subjectValue?.polarity === 'exclude') {
          set.delete(display);
        } else {
          set.add(display);
        }
      }
      const joined = [...set].join(', ');
      return joined
        ? { ...field, value: joined, status: 'confirmed' as const }
        : { ...field, value: 'To be confirmed', status: 'tbc' as const };
    }

    if (field.key === 'exclusions') {
      const exclUpdates = acceptedItems.filter((i) => i.subjectValue?.polarity === 'exclude');
      if (exclUpdates.length === 0) return field;
      const existingList =
        field.status === 'confirmed'
          ? field.value.split(',').map((s) => s.trim()).filter(Boolean)
          : [];
      const set = new Set(existingList);
      for (const item of exclUpdates) {
        set.add(prettyFeatureName(item.subject, item.later.evidence.quote));
      }
      return { ...field, value: [...set].join(', '), status: 'confirmed' as const };
    }

    const matches = acceptedItems.filter((i) => i.subject === field.key);
    const latestMatch = matches[matches.length - 1];
    if (!latestMatch) return field;
    return { ...field, value: latestMatch.later.evidence.quote, status: 'confirmed' as const };
  });

  return {
    version: nextVersion,
    id: locked.id,
    lockedAt,
    brief: nextBrief,
    findings: [...locked.findings, ...addedFindings],
    subjects: [...subjectMap.values()],
    openTopics: locked.openTopics.filter((t) => !acceptedItems.some((i) => i.subject === t)),
    sources: { ...locked.sources, [source]: laterMessage },
    history: [...locked.history, ...historyEntries],
  };
}

export function keepVersion(items: readonly ChangeItem[]): ChangeItem[] {
  return items.slice();
}
