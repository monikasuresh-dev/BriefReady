import { generateBrief } from './generate/brief';
import { generateChecklist } from './generate/checklist';
import { generateQuestions } from './generate/questions';
import { verifyFindings } from './guard';
import { compareFindings } from './ids';
import { languageNotices, TRUNCATED_MESSAGE } from './language';
import { MATCHERS } from './matchers';
import { GENERAL_CHECKLIST_MESSAGE, missingDecisions } from './missing';
import { foldForMatching } from './normalize';
import { detectProjectType } from './projectType';
import { resolveOverlaps } from './resolve';
import { segment } from './segment';
import { ENGINE_VERSION, RULES_VERSION } from './types';
import type { AnalysisResult, AnalyzeOptions, Finding, Notice } from './types';

export const DEFAULT_MAX_LENGTH = 50_000;

function limitText(input: string, maxLength: number): { text: string; truncated: boolean } {
  if (input.length <= maxLength) return { text: input, truncated: false };
  let cut = maxLength;
  const last = input.charCodeAt(cut - 1);
  if (cut > 0 && last >= 0xd800 && last <= 0xdbff) cut--; // never split a surrogate pair
  return { text: input.slice(0, cut), truncated: true };
}

/**
 * The pipeline of A5, always in this order:
 * 1 limit and notices, 2 segment, 3 project type, 4 matchers, 5 resolve overlaps,
 * 6 missing decisions (Phase 5), 7 guard, 8 generate (Phase 6).
 * Pure and deterministic: the same input and options always give a deep-equal result (I3).
 */
export function analyze(input: string, options: AnalyzeOptions = {}): AnalysisResult {
  const { text, truncated } = limitText(input, options.maxLength ?? DEFAULT_MAX_LENGTH);

  const notices: Notice[] = [...languageNotices(text)];
  if (truncated) notices.push({ code: 'truncated', message: TRUNCATED_MESSAGE });

  const segments = segment(text);
  const projectType = detectProjectType(text, options.projectType);
  if (projectType.type === 'general') {
    notices.push({ code: 'general-checklist', message: GENERAL_CHECKLIST_MESSAGE });
  }
  const folded = foldForMatching(text);

  let found: Finding[] = [];
  for (const matcher of MATCHERS) {
    found = [...found, ...matcher({ text, folded, segments, projectType: projectType.type, prior: found })];
  }
  found = resolveOverlaps(found);
  found = [...found, ...missingDecisions(projectType.type, found, text, folded)];

  const source = options.source ?? 'original';
  const stamped = found.sort(compareFindings).map((f) => ({
    ...f,
    source,
    related: f.related.map((r) => ({ ...r, source })),
  }));
  const guarded = verifyFindings({ [source]: text } as Record<typeof source, string>, stamped);
  const brief = generateBrief(projectType.type, guarded.findings);
  const checklist = generateChecklist(guarded.findings);
  const questions = generateQuestions(projectType.type, guarded.findings);

  return {
    input: text,
    projectType,
    findings: guarded.findings,
    brief,
    checklist,
    questions,
    notices,
    guard: guarded.guard,
    engineVersion: ENGINE_VERSION,
    rulesVersion: RULES_VERSION,
  };
}
