import { analyze } from '../analyze';
import type { Evidence, Finding, SourceId } from '../types';
import { buildConflictQuestion, buildRelativeDateQuestion } from './contradictions';
import type { LockedVersion } from './lock';
import { compareValues } from './normalise';
import { extractSubjects } from './subjects';
import type { SubjectValue } from './subjects';

export type ChangeKind = 'conflict' | 'new' | 'changed' | 'possible';

export interface ChangeItem {
  id: string;
  kind: ChangeKind;
  subject: string;
  label: string;
  locked?: { evidence: Evidence; sourceText: string };
  later: { evidence: Evidence; sourceText: string };
  summary: string;
  draftQuestion: string;
  note?: string;
  needsConfirmation?: boolean;
  subjectValue?: SubjectValue;
}

export interface ChangeSet {
  source: SourceId;
  laterMessage: string;
  items: ChangeItem[];
  counts: Record<ChangeKind, number>;
  unchangedCount: number;
}

function toEvidence(f: Finding): Evidence {
  return { source: f.source, quote: f.quote, start: f.start, end: f.end };
}

function subjectKeyForFinding(f: Finding): string | undefined {
  if (f.topic === 'features' && f.value) return `features:${f.value}`;
  return f.topic;
}

export function compareToVersion(locked: LockedVersion, laterMessage: string, index: number): ChangeSet {
  const source: SourceId = `later:${index}`;
  const laterResult = analyze(laterMessage, { source });
  const { subjects: laterSubjects } = extractSubjects(laterResult.findings);

  const lockedBySubject = new Map(locked.subjects.map((s) => [s.subject, s]));
  const items: ChangeItem[] = [];
  const handledSubjects = new Set<string>();
  let unchangedCount = 0;

  for (const laterSub of laterSubjects) {
    handledSubjects.add(laterSub.subject);
    const v1Sub = lockedBySubject.get(laterSub.subject);
    const laterEv = { evidence: laterSub.evidence, sourceText: laterMessage };

    if (!v1Sub) {
      const isOpen = locked.openTopics.includes(laterSub.subject);
      if (isOpen || laterSub.polarity === 'exclude') {
        items.push({
          id: `chg:${source}:${laterSub.subject}`,
          kind: 'changed',
          subject: laterSub.subject,
          label: laterSub.label,
          later: laterEv,
          summary: isOpen
            ? `Answers open topic “${laterSub.label}”: “${laterSub.evidence.quote}”.`
            : `Explicitly excludes “${laterSub.label}”: “${laterSub.evidence.quote}”.`,
          draftQuestion: `Can you confirm we should use “${laterSub.evidence.quote}” for ${laterSub.label}?`,
          note: isOpen ? 'This answers a point that was still open.' : undefined,
          subjectValue: laterSub,
        });
      } else {
        items.push({
          id: `new:${source}:${laterSub.subject}`,
          kind: 'new',
          subject: laterSub.subject,
          label: laterSub.label,
          later: laterEv,
          summary: `New requirement for ${laterSub.label}: “${laterSub.evidence.quote}”.`,
          draftQuestion: `You added “${laterSub.evidence.quote}”. Should we include this in version 2?`,
          subjectValue: laterSub,
        });
      }
      continue;
    }

    const v1Text = locked.sources[v1Sub.evidence.source] ?? '';
    const v1Ev = { evidence: v1Sub.evidence, sourceText: v1Text };

    // Polarity conflict (e.g. no login vs users log in)
    if (v1Sub.polarity !== laterSub.polarity) {
      items.push({
        id: `conflict:${source}:${laterSub.subject}`,
        kind: 'conflict',
        subject: laterSub.subject,
        label: laterSub.label,
        locked: v1Ev,
        later: laterEv,
        summary: `Version 1 had “${v1Sub.evidence.quote}”, later message says “${laterSub.evidence.quote}”.`,
        draftQuestion: buildConflictQuestion(laterSub.label, v1Sub.evidence.quote, laterSub.evidence.quote),
        subjectValue: laterSub,
      });
      continue;
    }

    const outcome = compareValues(v1Sub.value, laterSub.value);
    if (outcome === 'same') {
      unchangedCount++;
    } else if (outcome === 'incomparable') {
      items.push({
        id: `possible:${source}:${laterSub.subject}`,
        kind: 'possible',
        subject: laterSub.subject,
        label: laterSub.label,
        locked: v1Ev,
        later: laterEv,
        summary: `Possible change for ${laterSub.label}: “${laterSub.evidence.quote}”.`,
        draftQuestion: `Can you clarify how “${laterSub.evidence.quote}” relates to “${v1Sub.evidence.quote}”?`,
        note: 'Possible change: check with the client',
        subjectValue: laterSub,
      });
    } else {
      items.push({
        id: `conflict:${source}:${laterSub.subject}`,
        kind: 'conflict',
        subject: laterSub.subject,
        label: laterSub.label,
        locked: v1Ev,
        later: laterEv,
        summary: `Version 1 confirmed “${v1Sub.evidence.quote}”, later message asks for “${laterSub.evidence.quote}”.`,
        draftQuestion: buildConflictQuestion(laterSub.label, v1Sub.evidence.quote, laterSub.evidence.quote),
        subjectValue: laterSub,
      });
    }
  }

  // Handle Unclear / hedged / relative-date findings in laterMessage
  for (const f of laterResult.findings) {
    if (f.label !== 'Unclear' || f.start < 0) continue;
    const key = subjectKeyForFinding(f);
    if (!key || handledSubjects.has(key)) continue;

    const v1Sub = lockedBySubject.get(key);
    if (!v1Sub) continue;
    handledSubjects.add(key);

    const v1Text = locked.sources[v1Sub.evidence.source] ?? '';
    const v1Ev = { evidence: v1Sub.evidence, sourceText: v1Text };
    const laterEv = { evidence: toEvidence(f), sourceText: laterMessage };

    if (key === 'deadline' && v1Sub.value.type === 'date' && v1Sub.value.kind === 'absolute') {
      items.push({
        id: `conflict:${source}:${key}`,
        kind: 'conflict',
        subject: key,
        label: v1Sub.label,
        locked: v1Ev,
        later: laterEv,
        summary: `Version 1 confirmed “${v1Sub.evidence.quote}”, later message asks for “${f.quote}”.`,
        draftQuestion: buildRelativeDateQuestion(v1Sub.evidence.quote, f.quote),
        note: 'A relative date. Ask the client for the exact date.',
        needsConfirmation: true,
      });
    } else {
      items.push({
        id: `possible:${source}:${key}`,
        kind: 'possible',
        subject: key,
        label: v1Sub.label,
        locked: v1Ev,
        later: laterEv,
        summary: `Possible change for ${v1Sub.label}: “${f.quote}”.`,
        draftQuestion: `You mentioned “${f.quote}” (earlier “${v1Sub.evidence.quote}”). Should we update this?`,
        note: 'Possible change: check with the client',
      });
    }
  }

  const counts: Record<ChangeKind, number> = {
    conflict: items.filter((i) => i.kind === 'conflict').length,
    new: items.filter((i) => i.kind === 'new').length,
    changed: items.filter((i) => i.kind === 'changed').length,
    possible: items.filter((i) => i.kind === 'possible').length,
  };

  return { source, laterMessage, items, counts, unchangedCount };
}
