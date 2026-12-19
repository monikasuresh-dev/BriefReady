import type { AnalysisResult, Question } from '../types';

/** Collapses line breaks and runs of spaces, so pasted text can never start a new line of its own in an export. */
export function oneLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/**
 * Text from the client's request is untrusted: it can carry HTML, links, images or line breaks that would
 * become real structure when the exported Markdown is opened in a previewer. This keeps it as plain text.
 */
export function markdownInline(text: string): string {
  return oneLine(text)
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/[[\]]/g, '\\$&');
}

export interface ExportExtras {
  /** Question wording the person has edited, by question id. */
  questionEdits?: Readonly<Record<string, string>>;
  /** Custom questions that are still waiting for an answer. */
  extraQuestions?: readonly string[];
}

function questionLines(result: AnalysisResult, extras: ExportExtras, format: (text: string) => string): string[] {
  const lines = result.questions.map((q, i) => {
    const text = extras.questionEdits?.[q.id] ?? q.text;
    return `${i + 1}. [${q.priority}] ${format(text)}`;
  });
  (extras.extraQuestions ?? []).forEach((text, i) => {
    lines.push(`${result.questions.length + i + 1}. [Custom] ${format(text)}`);
  });
  return lines;
}

function fieldValue(result: AnalysisResult, edits: Readonly<Record<string, string>>): { label: string; value: string }[] {
  return result.brief.map((field) => {
    const edited = edits[field.key];
    return { label: field.label, value: edited !== undefined && edited.trim() !== '' ? edited : field.value };
  });
}

export function questionsToText(questions: readonly Question[]): string {
  const lines = ['A few quick questions before I start:'];
  questions.forEach((q, i) => {
    lines.push(`${i + 1}. ${oneLine(q.text)}`);
  });
  return lines.join('\n');
}

export function toMarkdown(
  result: AnalysisResult,
  edits: Readonly<Record<string, string>> = {},
  extras: ExportExtras = {},
): string {
  const lines: string[] = [
    '# Draft brief',
    '',
    '_Draft prepared with BriefReady. Review before sharing._',
    '',
    '## Brief',
    '',
  ];

  for (const { label, value } of fieldValue(result, edits)) {
    lines.push(`- **${label}:** ${markdownInline(value)}`);
  }

  lines.push('', '## Deliverables checklist', '');
  if (result.checklist.length === 0) {
    lines.push('- [ ] To be confirmed');
  } else {
    for (const item of result.checklist) {
      lines.push(`- [ ] ${markdownInline(item.text)}`);
    }
  }

  lines.push('', '## Questions for the client', '');
  lines.push(...questionLines(result, extras, markdownInline));

  return lines.join('\n');
}

export function toPlainText(
  result: AnalysisResult,
  edits: Readonly<Record<string, string>> = {},
  extras: ExportExtras = {},
): string {
  const lines: string[] = [
    'Draft brief',
    'Draft prepared with BriefReady. Review before sharing.',
    '',
    'Brief:',
  ];

  for (const { label, value } of fieldValue(result, edits)) {
    lines.push(`${label}: ${oneLine(value)}`);
  }

  lines.push('', 'Deliverables checklist:');
  if (result.checklist.length === 0) {
    lines.push('- To be confirmed');
  } else {
    for (const item of result.checklist) {
      lines.push(`- ${oneLine(item.text)}`);
    }
  }

  lines.push('', 'Questions for the client:');
  lines.push(...questionLines(result, extras, oneLine));

  return lines.join('\n');
}
