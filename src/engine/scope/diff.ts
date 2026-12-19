import { analyze } from "../analyze";
import type { Evidence, Finding, SourceId } from "../types";
import {
  buildConflictQuestion,
  buildRelativeDateQuestion,
} from "./contradictions";
import type { LockedVersion } from "./lock";
import { compareValues, parseAmount } from "./normalise";
import { extractSubjects } from "./subjects";
import type { SubjectValue } from "./subjects";

export type ChangeKind = "conflict" | "new" | "changed" | "possible";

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
  /** The version the message was compared against (older results have none). */
  baselineVersion?: number;
}

function toEvidence(f: Finding): Evidence {
  return { source: f.source, quote: f.quote, start: f.start, end: f.end };
}

function subjectKeyForFinding(f: Finding): string | undefined {
  if (f.topic === "features" && f.value) return `features:${f.value}`;
  return f.topic;
}

function normQuote(q: string): string {
  return q.trim().replace(/\s+/g, " ").toLowerCase();
}

export function compareToVersion(
  locked: LockedVersion,
  laterMessage: string,
  index: number,
): ChangeSet {
  const source: SourceId = `later:${index}`;
  const verName = `Version ${locked.version}`;
  const nextVerName = `version ${locked.version + 1}`;
  const laterResult = analyze(laterMessage, { source });
  const { subjects: laterSubjects } = extractSubjects(laterResult.findings);

  const lockedBySubject = new Map(locked.subjects.map((s) => [s.subject, s]));
  const existingLockedQuotes = new Set(
    locked.findings
      .filter((f) => f.quote.trim().length > 0)
      .map((f) => `${f.label}|${f.topic}|${f.polarity}|${normQuote(f.quote)}`),
  );

  const items: ChangeItem[] = [];
  const handledSubjects = new Set<string>();
  let unchangedCount = 0;

  for (const laterSub of laterSubjects) {
    handledSubjects.add(laterSub.subject);
    const baseSub = lockedBySubject.get(laterSub.subject);
    const laterEv = { evidence: laterSub.evidence, sourceText: laterMessage };

    if (!baseSub) {
      // If this exact Confirmed finding quote already existed in the locked version, skip it as unchanged.
      const baseTopic = laterSub.subject.startsWith("features:")
        ? "features"
        : laterSub.subject;
      if (
        existingLockedQuotes.has(
          `Confirmed|${baseTopic}|${laterSub.polarity}|${normQuote(laterSub.evidence.quote)}`,
        )
      ) {
        unchangedCount++;
        continue;
      }

      const isOpen = locked.openTopics.includes(laterSub.subject);
      if (isOpen || laterSub.polarity === "exclude") {
        items.push({
          id: `chg:${source}:${laterSub.subject}`,
          kind: "changed",
          subject: laterSub.subject,
          label: laterSub.label,
          later: laterEv,
          summary: isOpen
            ? `Answers open topic “${laterSub.label}”: “${laterSub.evidence.quote}”.`
            : `Explicitly excludes “${laterSub.label}”: “${laterSub.evidence.quote}”.`,
          draftQuestion: `Can you confirm we should use “${laterSub.evidence.quote}” for ${laterSub.label}?`,
          note: isOpen
            ? "This answers a point that was still open."
            : undefined,
          subjectValue: laterSub,
        });
      } else {
        items.push({
          id: `new:${source}:${laterSub.subject}`,
          kind: "new",
          subject: laterSub.subject,
          label: laterSub.label,
          later: laterEv,
          summary: `New requirement for ${laterSub.label}: “${laterSub.evidence.quote}”.`,
          draftQuestion: `You added “${laterSub.evidence.quote}”. Should we include this in ${nextVerName}?`,
          subjectValue: laterSub,
        });
      }
      continue;
    }

    const baseText = locked.sources[baseSub.evidence.source] ?? "";
    const baseEv = { evidence: baseSub.evidence, sourceText: baseText };

    // Polarity conflict (e.g. no login vs users log in)
    if (baseSub.polarity !== laterSub.polarity) {
      items.push({
        id: `conflict:${source}:${laterSub.subject}`,
        kind: "conflict",
        subject: laterSub.subject,
        label: laterSub.label,
        locked: baseEv,
        later: laterEv,
        summary: `${verName} had “${baseSub.evidence.quote}”, later message says “${laterSub.evidence.quote}”.`,
        draftQuestion: buildConflictQuestion(
          laterSub.label,
          baseSub.evidence.quote,
          laterSub.evidence.quote,
        ),
        subjectValue: laterSub,
      });
      continue;
    }

    // Exact same quote repeated when client pastes original text + extra notes -> unchanged!
    if (
      normQuote(baseSub.evidence.quote) === normQuote(laterSub.evidence.quote)
    ) {
      unchangedCount++;
      continue;
    }

    const outcome = compareValues(baseSub.value, laterSub.value);
    if (outcome === "same") {
      unchangedCount++;
    } else if (outcome === "incomparable") {
      items.push({
        id: `possible:${source}:${laterSub.subject}`,
        kind: "possible",
        subject: laterSub.subject,
        label: laterSub.label,
        locked: baseEv,
        later: laterEv,
        summary: `Possible change for ${laterSub.label}: “${laterSub.evidence.quote}”.`,
        draftQuestion: `Can you clarify how “${laterSub.evidence.quote}” relates to “${baseSub.evidence.quote}”?`,
        note: "Possible change: check with the client",
        subjectValue: laterSub,
      });
    } else {
      items.push({
        id: `conflict:${source}:${laterSub.subject}`,
        kind: "conflict",
        subject: laterSub.subject,
        label: laterSub.label,
        locked: baseEv,
        later: laterEv,
        summary: `${verName} confirmed “${baseSub.evidence.quote}”, later message asks for “${laterSub.evidence.quote}”.`,
        draftQuestion: buildConflictQuestion(
          laterSub.label,
          baseSub.evidence.quote,
          laterSub.evidence.quote,
        ),
        subjectValue: laterSub,
      });
    }
  }

  // Handle Unclear / hedged / relative-date findings in laterMessage
  for (const f of laterResult.findings) {
    if (f.label !== "Unclear" || f.start < 0) continue;
    const key = subjectKeyForFinding(f);
    if (!key || handledSubjects.has(key)) continue;

    // Skip unchanged vague/unclear phrases repeated verbatim from the baseline request
    if (
      existingLockedQuotes.has(
        `Unclear|${f.topic}|${f.polarity}|${normQuote(f.quote)}`,
      )
    ) {
      handledSubjects.add(key);
      unchangedCount++;
      continue;
    }

    const baseSub = lockedBySubject.get(key);
    if (!baseSub) {
      // A budget figure with no earlier figure to compare against is still worth raising.
      const amount = key === "budget" ? parseAmount(f.quote) : undefined;
      if (!amount) continue;
      // An amount already present in an earlier message is not a change.
      if (Object.values(locked.sources).some((text) => normQuote(text).includes(normQuote(f.quote)))) {
        handledSubjects.add(key);
        unchangedCount++;
        continue;
      }
      handledSubjects.add(key);
      items.push({
        id: `possible:${source}:${key}`,
        kind: "possible",
        subject: key,
        label: "Budget",
        later: { evidence: toEvidence(f), sourceText: laterMessage },
        summary: `Possible budget: “${f.quote}”. ${verName} had no confirmed budget.`,
        draftQuestion: `Is “${f.quote}” your total budget, and in which currency?`,
        note: "Possible change: check with the client",
        subjectValue: {
          subject: key,
          type: "amount",
          value: amount,
          polarity: "include",
          label: "Budget",
          evidence: toEvidence(f),
        },
      });
      continue;
    }
    handledSubjects.add(key);

    const baseText = locked.sources[baseSub.evidence.source] ?? "";
    const baseEv = { evidence: baseSub.evidence, sourceText: baseText };
    const laterEv = { evidence: toEvidence(f), sourceText: laterMessage };

    if (
      key === "deadline" &&
      baseSub.value.type === "date" &&
      baseSub.value.kind === "absolute"
    ) {
      items.push({
        id: `conflict:${source}:${key}`,
        kind: "conflict",
        subject: key,
        label: baseSub.label,
        locked: baseEv,
        later: laterEv,
        summary: `${verName} confirmed “${baseSub.evidence.quote}”, later message asks for “${f.quote}”.`,
        draftQuestion: buildRelativeDateQuestion(
          baseSub.evidence.quote,
          f.quote,
        ),
        note: "A relative date. Ask the client for the exact date.",
        needsConfirmation: true,
      });
    } else {
      items.push({
        id: `possible:${source}:${key}`,
        kind: "possible",
        subject: key,
        label: baseSub.label,
        locked: baseEv,
        later: laterEv,
        summary: `Possible change for ${baseSub.label}: “${f.quote}”.`,
        draftQuestion: `You mentioned “${f.quote}” (earlier “${baseSub.evidence.quote}”). Should we update this?`,
        note: "Possible change: check with the client",
      });
    }
  }

  const counts: Record<ChangeKind, number> = {
    conflict: items.filter((i) => i.kind === "conflict").length,
    new: items.filter((i) => i.kind === "new").length,
    changed: items.filter((i) => i.kind === "changed").length,
    possible: items.filter((i) => i.kind === "possible").length,
  };

  return { source, laterMessage, items, counts, unchangedCount, baselineVersion: locked.version };
}
