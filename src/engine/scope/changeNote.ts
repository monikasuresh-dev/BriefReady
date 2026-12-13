import type { ChangeItem, ChangeSet } from './diff';

export type ChangeDecision = 'accept' | 'keep' | 'ask' | 'park' | 'ignore';

export function clarificationQuestion(item: ChangeItem): string {
  return item.draftQuestion;
}

export function changeNote(
  changeSet: ChangeSet,
  decisions: Readonly<Record<string, ChangeDecision>>,
): string {
  const lines: string[] = [
    '# Scope Change Note',
    '',
    `Source: ${changeSet.source}`,
    '',
  ];
  for (const item of changeSet.items) {
    const decision = decisions[item.id] ?? 'keep';
    const v1Part = item.locked ? `Version 1: “${item.locked.evidence.quote}” | ` : '';
    lines.push(
      `- **[${item.kind.toUpperCase()}] ${item.label}** (${decision}): ${v1Part}Later: “${item.later.evidence.quote}”`,
    );
  }
  return lines.join('\n');
}
