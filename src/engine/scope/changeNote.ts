import { markdownInline } from '../generate/markdown';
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
    const v1Part = item.locked
      ? `Version ${changeSet.baselineVersion ?? 1}: “${markdownInline(item.locked.evidence.quote)}” | `
      : '';
    lines.push(
      `- **[${item.kind.toUpperCase()}] ${item.label}** (${decision}): ${v1Part}Later: “${markdownInline(item.later.evidence.quote)}”`,
    );
  }
  return lines.join('\n');
}
