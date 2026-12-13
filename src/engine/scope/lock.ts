import type { AnalysisResult, BriefField, Finding, SourceId } from '../types';
import { extractSubjects } from './subjects';
import type { SubjectValue } from './subjects';

export interface VersionHistoryEntry {
  changeId: string;
  from: string;
  to: string;
  decision: 'accept' | 'keep' | 'ask';
  quotes: string[];
}

export interface LockedVersion {
  readonly version: number;
  readonly id: string;
  readonly lockedAt: string;
  readonly brief: readonly BriefField[];
  readonly findings: readonly Finding[];
  readonly subjects: readonly SubjectValue[];
  readonly openTopics: readonly string[];
  readonly sources: Readonly<Record<SourceId, string>>;
  readonly history: readonly VersionHistoryEntry[];
}

function deepFreeze<T>(obj: T): T {
  if (typeof obj === 'object' && obj !== null && !Object.isFrozen(obj)) {
    Object.freeze(obj);
    for (const val of Object.values(obj as Record<string, unknown>)) {
      deepFreeze(val);
    }
  }
  return obj;
}

export function lockVersion(
  result: AnalysisResult,
  edits: Readonly<Record<string, string>>,
  meta: { id: string; lockedAt: string; sources?: Record<SourceId, string> },
): LockedVersion {
  const brief = result.brief.map((field) => {
    const edited = edits[field.key];
    return edited !== undefined && edited.trim() !== ''
      ? { ...field, value: edited }
      : { ...field };
  });
  const findings = result.findings.filter((f) => f.label === 'Confirmed' && f.verified);
  const { subjects, openTopics } = extractSubjects(result.findings);
  const sources: Record<SourceId, string> = {
    original: result.input,
    ...(meta.sources ?? {}),
  };

  return deepFreeze({
    version: 1,
    id: meta.id,
    lockedAt: meta.lockedAt,
    brief,
    findings,
    subjects,
    openTopics,
    sources,
    history: [],
  });
}
