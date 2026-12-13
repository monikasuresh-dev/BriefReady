import type { AnalysisResult, Question } from '../types';

export function questionsToText(questions: readonly Question[]): string {
  const lines = ['A few quick questions before I start:'];
  questions.forEach((q, i) => {
    lines.push(`${i + 1}. ${q.text}`);
  });
  return lines.join('\n');
}

export function toMarkdown(result: AnalysisResult, edits: Readonly<Record<string, string>> = {}): string {
  const lines: string[] = [
    '# Draft brief',
    '',
    '_Draft prepared with BriefReady. Review before sharing._',
    '',
    '## Brief',
    '',
  ];

  for (const field of result.brief) {
    const edited = edits[field.key];
    const value = edited !== undefined && edited.trim() !== '' ? edited : field.value;
    lines.push(`- **${field.label}:** ${value}`);
  }

  lines.push('', '## Deliverables checklist', '');
  if (result.checklist.length === 0) {
    lines.push('- [ ] To be confirmed');
  } else {
    for (const item of result.checklist) {
      lines.push(`- [ ] ${item.text}`);
    }
  }

  lines.push('', '## Questions for the client', '');
  result.questions.forEach((q, i) => {
    lines.push(`${i + 1}. [${q.priority}] ${q.text}`);
  });

  return lines.join('\n');
}

export function toPlainText(result: AnalysisResult, edits: Readonly<Record<string, string>> = {}): string {
  const lines: string[] = [
    'Draft brief',
    'Draft prepared with BriefReady. Review before sharing.',
    '',
    'Brief:',
  ];

  for (const field of result.brief) {
    const edited = edits[field.key];
    const value = edited !== undefined && edited.trim() !== '' ? edited : field.value;
    lines.push(`${field.label}: ${value}`);
  }

  lines.push('', 'Deliverables checklist:');
  if (result.checklist.length === 0) {
    lines.push('- To be confirmed');
  } else {
    for (const item of result.checklist) {
      lines.push(`- ${item.text}`);
    }
  }

  lines.push('', 'Questions for the client:');
  result.questions.forEach((q, i) => {
    lines.push(`${i + 1}. [${q.priority}] ${q.text}`);
  });

  return lines.join('\n');
}
