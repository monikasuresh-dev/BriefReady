import appChecklist from '../rules/checklists/app.json';
import brandingChecklist from '../rules/checklists/branding.json';
import generalChecklist from '../rules/checklists/general.json';
import videoChecklist from '../rules/checklists/video.json';
import websiteChecklist from '../rules/checklists/website.json';
import writingChecklist from '../rules/checklists/writing.json';
import { asArray, asRecord, asString, makeFinding, overlapsAny } from './matchers/common';
import { compilePattern, findAll } from './rules';
import type { Finding, Label, Priority, ProjectType } from './types';

export const GENERAL_CHECKLIST_MESSAGE =
  'We could not tell what kind of project this is, so we used a general checklist. You can change the project type.';

interface CueRule {
  id: string;
  pattern: RegExp;
  label: 'Confirmed' | 'Unclear';
  value?: string;
}

export interface ChecklistDecision {
  id: string;
  label: string;
  priority: Priority;
  coveredByTopics: string[];
  cues: CueRule[];
  reason: string;
  question: string;
}

function parseChecklist(raw: unknown, where: string): ChecklistDecision[] {
  const root = asRecord(raw, where);
  return asArray(root.decisions, `${where}.decisions`).map((item) => {
    const rec = asRecord(item, `${where} decision`);
    const id = asString(rec.id, `${where}.id`);
    const cues = asArray(rec.cues, `${id}.cues`).map((c) => {
      const cue = asRecord(c, `${id}.cue`);
      const cueId = asString(cue.id, `${id}.cue.id`);
      return {
        id: cueId,
        pattern: compilePattern(asString(cue.pattern, `${cueId}.pattern`), cueId),
        label: asString(cue.label, `${cueId}.label`) as 'Confirmed' | 'Unclear',
        value: cue.value === undefined ? undefined : asString(cue.value, `${cueId}.value`),
      };
    });
    return {
      id,
      label: asString(rec.label, `${id}.label`),
      priority: asString(rec.priority, `${id}.priority`) as Priority,
      coveredByTopics: asArray(rec.coveredByTopics, `${id}.coveredByTopics`).map((t) =>
        asString(t, `${id}.coveredByTopic`),
      ),
      cues,
      reason: asString(rec.reason, `${id}.reason`),
      question: asString(rec.question, `${id}.question`),
    };
  });
}

const CHECKLISTS: Readonly<Record<ProjectType, ChecklistDecision[]>> = {
  website: parseChecklist(websiteChecklist, 'website.json'),
  app: parseChecklist(appChecklist, 'app.json'),
  branding: parseChecklist(brandingChecklist, 'branding.json'),
  video: parseChecklist(videoChecklist, 'video.json'),
  writing: parseChecklist(writingChecklist, 'writing.json'),
  general: parseChecklist(generalChecklist, 'general.json'),
};

export function getChecklist(projectType: ProjectType): readonly ChecklistDecision[] {
  return CHECKLISTS[projectType];
}

function matchesTopicSpec(f: Finding, spec: string): boolean {
  if (spec.startsWith('features:')) {
    const featureId = spec.slice('features:'.length);
    return f.topic === 'features' && f.value === featureId;
  }
  return f.polarity === 'include' && f.topic === spec;
}

function isCovered(decision: ChecklistDecision, findings: readonly Finding[]): boolean {
  return findings.some((f) => {
    if (f.label !== 'Confirmed' && f.label !== 'Unclear') return false;
    return decision.coveredByTopics.some((spec) => matchesTopicSpec(f, spec));
  });
}

function hasExistingMissing(decision: ChecklistDecision, findings: readonly Finding[]): boolean {
  return findings.some(
    (f) => f.label === 'Missing' && (f.topic === decision.id || decision.coveredByTopics.includes(f.topic)),
  );
}

/**
 * Step 6 of the pipeline: runs decision cues over the text, then emits a Missing finding
 * for every checklist decision not yet covered by a Confirmed or Unclear finding.
 */
export function missingDecisions(
  projectType: ProjectType,
  findings: readonly Finding[],
  text: string,
  folded: string,
): Finding[] {
  const checklist = CHECKLISTS[projectType];
  const cueFindings: Finding[] = [];
  const claimedSpans = findings.filter((f) => f.start >= 0);

  for (const decision of checklist) {
    if (isCovered(decision, findings)) continue;
    for (const cue of decision.cues) {
      const spans = findAll(cue.pattern, folded).filter(
        (s) => !overlapsAny(s.start, s.end, claimedSpans) && !overlapsAny(s.start, s.end, cueFindings),
      );
      const first = spans[0];
      if (!first) continue;
      cueFindings.push(
        makeFinding({
          ruleId: `cue:${cue.id}`,
          label: cue.label as Label,
          category: 'decision',
          topic: decision.id,
          value: cue.value,
          priority: decision.priority,
          reason: decision.reason,
          question: decision.question,
          start: first.start,
          end: first.end,
          quote: text.slice(first.start, first.end),
        }),
      );
      break;
    }
  }

  const allSoFar = [...findings, ...cueFindings];
  const missing: Finding[] = [];

  for (const decision of checklist) {
    if (isCovered(decision, allSoFar) || hasExistingMissing(decision, allSoFar)) continue;
    missing.push(
      makeFinding({
        ruleId: `checklist:${projectType}:${decision.id}`,
        label: 'Missing',
        category: 'decision',
        topic: decision.id,
        priority: decision.priority,
        reason: decision.reason,
        question: decision.question,
      }),
    );
  }

  return [...cueFindings, ...missing];
}
