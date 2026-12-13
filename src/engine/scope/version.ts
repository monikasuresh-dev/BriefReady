import type { ChangeItem } from './diff';
import type { LockedVersion, VersionHistoryEntry } from './lock';

export function acceptChanges(
  locked: LockedVersion,
  acceptedItems: readonly ChangeItem[],
  laterMessage: string,
  source: `later:${number}`,
  lockedAt: string,
): LockedVersion {
  if (acceptedItems.length === 0) return locked;

  const subjectMap = new Map(locked.subjects.map((s) => [s.subject, s]));
  const historyEntries: VersionHistoryEntry[] = [];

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
  }

  return {
    version: locked.version + 1,
    id: locked.id,
    lockedAt,
    brief: locked.brief.map((field) => {
      const match = acceptedItems.find((i) => i.subject === field.key || (field.key === 'features' && i.subject.startsWith('features:')));
      if (!match) return field;
      return { ...field, value: match.later.evidence.quote, status: 'confirmed' as const };
    }),
    findings: locked.findings,
    subjects: [...subjectMap.values()],
    openTopics: locked.openTopics.filter((t) => !acceptedItems.some((i) => i.subject === t)),
    sources: { ...locked.sources, [source]: laterMessage },
    history: [...locked.history, ...historyEntries],
  };
}

export function keepVersion(items: readonly ChangeItem[]): ChangeItem[] {
  return items.slice();
}
