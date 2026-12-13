import templatesData from '../../rules/question-templates.json';
import { compareStrings } from '../ids';
import { asRecord, asString } from '../matchers/common';
import { getChecklist } from '../missing';
import type { Finding, Priority, ProjectType, Question } from '../types';

const PRIORITY_RANK: Readonly<Record<Priority, number>> = {
  Blocking: 0,
  Important: 1,
  'Nice to know': 2,
};

const FALLBACK_QUESTION = asString(
  asRecord(asRecord(templatesData, 'question-templates.json').fallback, 'fallback').question,
  'fallback.question',
);

function checklistRank(projectType: ProjectType, topic: string): number {
  const checklist = getChecklist(projectType);
  const idx = checklist.findIndex((d) => d.id === topic || d.coveredByTopics.includes(topic));
  return idx === -1 ? checklist.length : idx;
}

const LOWERABLE_STARTERS = /^(What|Which|Who|When|Where|How|Can|Could|Do|Does|Is|Are|Should|Will|Would)\b/;

function contextualizeQuestion(f: Finding, baseQuestion: string): string {
  if (f.label !== 'Unclear' || !f.verified || !f.quote) return baseQuestion;
  const trimmedQuote = f.quote.trim();
  if (!trimmedQuote || trimmedQuote.length > 28 || trimmedQuote.split(/\s+/).length > 4) {
    return baseQuestion;
  }
  if (baseQuestion.toLowerCase().includes(trimmedQuote.toLowerCase()) || baseQuestion.includes('“')) {
    return baseQuestion;
  }
  if (!LOWERABLE_STARTERS.test(baseQuestion)) return baseQuestion;
  const lowered = baseQuestion.charAt(0).toLowerCase() + baseQuestion.slice(1);
  const candidate = `When you say “${trimmedQuote}”, ${lowered}`;
  return candidate.trim().split(/\s+/).length <= 25 ? candidate : baseQuestion;
}

/**
 * Generates one ranked Question per topic from Unclear and Missing findings.
 * When a topic has both Unclear and Missing, the Unclear finding wins.
 */
export function generateQuestions(projectType: ProjectType, findings: readonly Finding[]): Question[] {
  const byTopic = new Map<string, Finding>();
  for (const f of findings) {
    if (f.label !== 'Unclear' && f.label !== 'Missing') continue;
    const existing = byTopic.get(f.topic);
    if (!existing || (existing.label === 'Missing' && f.label === 'Unclear')) {
      byTopic.set(f.topic, f);
    }
  }

  const ordered = [...byTopic.values()].sort((a, b) => {
    const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (pDiff !== 0) return pDiff;
    const cDiff = checklistRank(projectType, a.topic) - checklistRank(projectType, b.topic);
    if (cDiff !== 0) return cDiff;
    if (a.start !== b.start) return a.start - b.start;
    return compareStrings(a.topic, b.topic);
  });

  return ordered.map((f) => ({
    id: `q:${f.id}`,
    priority: f.priority,
    text: contextualizeQuestion(f, f.question ?? FALLBACK_QUESTION),
    topic: f.topic,
    findingId: f.id,
  }));
}
