import { generateBrief } from '../generate/brief';
import { generateChecklist } from '../generate/checklist';
import { generateQuestions } from '../generate/questions';
import { verifyFindings } from '../guard';
import { compareFindings, findingId } from '../ids';
import type { AnalysisResult, Category, Finding, SourceId } from '../types';

export interface ReplyQuestionMeta {
  id: string;
  topic: string;
  t: 'date' | 'single' | 'multi' | 'text' | 'style';
}

export interface ReplyStyleChoice {
  hero: string;
  layout: string;
  nav: string;
  palette: string;
  font: string;
  motion: string;
}

export interface ReplyInput {
  id: string;
  h: string;
  a: Record<string, string | string[] | null>;
  st?: ReplyStyleChoice;
}

export interface ReplyHistoryItem {
  topic: string;
  replacedFinding: Finding;
  replyQuote: string;
  source: SourceId;
}

function categoryForTopic(topic: string): Category {
  if (topic === 'deadline') return 'date';
  if (topic === 'style') return 'style';
  if (topic === 'features') return 'feature';
  if (topic === 'content-owner' || topic === 'domain-hosting' || topic === 'footage-script' || topic === 'music-voiceover') {
    return 'responsibility';
  }
  if (topic === 'deliverable') return 'deliverable';
  return 'constraint';
}

function formatAnswerText(
  answer: string | string[],
  q: ReplyQuestionMeta,
  style?: ReplyStyleChoice,
): string {
  if (q.t === 'style' && style) {
    return `${style.palette}, ${style.hero}, ${style.layout}, ${style.nav}, ${style.font}, ${style.motion}`;
  }
  return Array.isArray(answer) ? answer.join(', ') : answer;
}

/**
 * Pure Phase 16 reply merge: turns answered client questions into Confirmed findings
 * sourced from `reply:<briefId>:<questionId>`, moves replaced Unclear/Missing findings
 * to history, verifies all quotes over both sources, and regenerates brief/checklist/questions.
 */
export function mergeReply(
  result: AnalysisResult,
  reply: ReplyInput,
  existingSources: Record<SourceId, string>,
  questions: readonly ReplyQuestionMeta[],
): { result: AnalysisResult; sources: Record<SourceId, string>; history: ReplyHistoryItem[]; updatedCount: number } {
  const sources: Record<SourceId, string> = { ...existingSources };
  const history: ReplyHistoryItem[] = [];
  let findings = result.findings.slice();
  let updatedCount = 0;

  for (const q of questions) {
    const rawAnswer = reply.a[q.id];
    if (rawAnswer === undefined || rawAnswer === null) continue;
    if (Array.isArray(rawAnswer) && rawAnswer.length === 0) continue;
    if (typeof rawAnswer === 'string' && rawAnswer.trim() === '') continue;

    const quote = formatAnswerText(rawAnswer, q, reply.st);
    const source: SourceId = `reply:${reply.id}:${q.id}`;
    sources[source] = quote;

    const toReplace = findings.filter(
      (f) => f.topic === q.topic && (f.label === 'Unclear' || f.label === 'Missing'),
    );
    for (const old of toReplace) {
      history.push({ topic: q.topic, replacedFinding: old, replyQuote: quote, source });
    }
    findings = findings.filter(
      (f) => !(f.topic === q.topic && (f.label === 'Unclear' || f.label === 'Missing')),
    );

    const ruleId = `reply:${q.topic}`;
    findings.push({
      id: findingId(ruleId, 0),
      label: 'Confirmed',
      category: categoryForTopic(q.topic),
      topic: q.topic,
      polarity: 'include',
      value: quote,
      quote,
      start: 0,
      end: quote.length,
      source,
      related: [],
      reason: 'Confirmed by the client in their reply.',
      priority: 'Important',
      ruleId,
      verified: false,
    });
    updatedCount++;
  }

  const guarded = verifyFindings(sources, findings.sort(compareFindings));
  const brief = generateBrief(result.projectType.type, guarded.findings);
  const checklist = generateChecklist(guarded.findings);
  const nextQuestions = generateQuestions(result.projectType.type, guarded.findings);

  return {
    result: {
      ...result,
      findings: guarded.findings,
      brief,
      checklist,
      questions: nextQuestions,
      guard: guarded.guard,
    },
    sources,
    history,
    updatedCount,
  };
}
