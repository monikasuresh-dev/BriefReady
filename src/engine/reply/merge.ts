import { generateBrief } from "../generate/brief";
import { generateChecklist } from "../generate/checklist";
import { generateQuestions } from "../generate/questions";
import { verifyFindings } from "../guard";
import { compareFindings, findingId } from "../ids";
import type { AnalysisResult, Category, Finding, SourceId } from "../types";
import { clarificationFor, CUSTOM_QUESTION_PREFIX } from "./validate";

export interface ReplyQuestionMeta {
  id: string;
  topic: string;
  t: "date" | "single" | "multi" | "text" | "style";
  x?: string;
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
  if (topic === "deadline") return "date";
  if (topic === "style") return "style";
  if (topic === "features") return "feature";
  if (
    topic === "content-owner" ||
    topic === "domain-hosting" ||
    topic === "footage-script" ||
    topic === "music-voiceover"
  ) {
    return "responsibility";
  }
  if (topic === "deliverable") return "deliverable";
  return "constraint";
}

function formatAnswerText(
  answer: string | string[],
  q: ReplyQuestionMeta,
  style?: ReplyStyleChoice,
): string {
  if (q.t === "style" && style) {
    return `${style.palette}, ${style.hero}, ${style.layout}, ${style.nav}, ${style.font}, ${style.motion}`;
  }
  return Array.isArray(answer) ? answer.join(", ") : answer;
}

export interface ReplyToApply {
  reply: ReplyInput;
  questions: readonly ReplyQuestionMeta[];
}

/**
 * Applies saved replies, in order, on top of a fresh analysis. Keeping the replies (not just the merged
 * result) is what lets client answers survive a change of project type or a corrected request.
 */
export function foldReplies(result: AnalysisResult, replies: readonly ReplyToApply[]): AnalysisResult {
  let current = result;
  for (const item of replies) {
    current = mergeReply(current, item.reply, { original: current.input }, item.questions).result;
  }
  return current;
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
): {
  result: AnalysisResult;
  sources: Record<SourceId, string>;
  history: ReplyHistoryItem[];
  updatedCount: number;
  unclearTopics: string[];
} {
  const sources: Record<SourceId, string> = { ...existingSources };
  for (const f of result.findings) {
    if (
      f.source.startsWith("reply:") &&
      f.verified &&
      sources[f.source] === undefined &&
      f.start === 0 &&
      f.end === f.quote.length
    ) {
      sources[f.source] = f.quote;
    }
  }
  const history: ReplyHistoryItem[] = [];
  let findings = result.findings.slice();
  let updatedCount = 0;
  const unclearTopics: string[] = [];

  for (const q of questions) {
    const rawAnswer = reply.a[q.id];
    if (rawAnswer === undefined || rawAnswer === null) continue;
    if (Array.isArray(rawAnswer) && rawAnswer.length === 0) continue;
    if (typeof rawAnswer === "string" && rawAnswer.trim() === "") continue;

    const quote = formatAnswerText(rawAnswer, q, reply.st);
    const source: SourceId = `reply:${reply.id}:${q.id}`;
    sources[source] = quote;

    // A custom question is open-ended: any answer counts, and it closes no checklist gap.
    const custom = q.id.startsWith(CUSTOM_QUESTION_PREFIX);
    const clarification =
      !custom && q.t === "text" ? clarificationFor(q.topic, quote) : null;

    const toReplace = custom
      ? []
      : findings.filter(
          (f) =>
            f.topic === q.topic &&
            (f.label === "Unclear" || f.label === "Missing"),
        );
    for (const old of clarification ? [] : toReplace) {
      history.push({
        topic: q.topic,
        replacedFinding: old,
        replyQuote: quote,
        source,
      });
    }
    findings = findings.filter(
      (f) =>
        custom ||
        (!(
          f.topic === q.topic &&
          (f.label === "Unclear" || f.label === "Missing")
        ) &&
          !(
            q.topic !== "features" &&
            q.topic !== "scope" &&
            f.topic === q.topic &&
            f.source.startsWith("reply:") &&
            !clarification
          )),
    );

    const baseRuleId = `reply:${q.topic}`;
    const ruleId = findings.some((f) => f.ruleId === baseRuleId)
      ? `reply:${q.topic}:${reply.id}:${q.id}`
      : baseRuleId;
    findings.push({
      id: findingId(ruleId, 0),
      label: clarification ? "Unclear" : "Confirmed",
      category: categoryForTopic(q.topic),
      topic: q.topic,
      polarity: "include",
      value: quote,
      quote,
      start: 0,
      end: quote.length,
      source,
      related: [],
      reason: clarification
        ? "The client’s reply does not answer this question yet."
        : custom && q.x
          ? `Client’s answer to your question: “${q.x}”`
          : "Confirmed by the client in their reply.",
      ...(clarification ? { question: clarification } : {}),
      priority: "Important",
      ruleId,
      verified: false,
    });
    if (clarification) unclearTopics.push(q.topic);
    else updatedCount++;
  }

  const guarded = verifyFindings(sources, findings.sort(compareFindings));
  const brief = generateBrief(result.projectType.type, guarded.findings);
  const checklist = generateChecklist(guarded.findings);
  const nextQuestions = generateQuestions(
    result.projectType.type,
    guarded.findings,
  );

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
    unclearTopics,
  };
}
