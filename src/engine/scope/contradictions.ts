export function buildConflictQuestion(subjectLabel: string, v1Quote: string, laterQuote: string): string {
  return `Earlier you confirmed “${v1Quote}” for ${subjectLabel} and now ask for “${laterQuote}”. Which should we use?`;
}

export function buildRelativeDateQuestion(v1Quote: string, laterQuote: string): string {
  return `Earlier you confirmed “${v1Quote}” and now mention “${laterQuote}”. Can you confirm the exact date?`;
}
