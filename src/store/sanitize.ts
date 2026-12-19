import { PROJECT_TYPES } from "../engine";
import type { AnalysisResult, BriefField, Finding, ProjectType } from "../engine";
import type { ChangeItem } from "../engine/scope/diff";
import type { LockedVersion } from "../engine/scope/lock";
import { validateLinkPayload, validateReplyPayload } from "../link/codec";
import type { LinkQuestion } from "../link/payload";
import type {
  CustomChecklistEntry,
  CustomQuestion,
  SavedIssuedLink,
  SavedReply,
} from "./autosave";

// Everything read back from localStorage is untrusted: it may be from an older version, edited by hand,
// half-written, or from another tool on the same origin. These checks keep a bad value from reaching the
// screen, where it would crash the page on every load. A bad item is dropped; the rest is kept.

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const LABELS = new Set(["Confirmed", "Unclear", "Missing"]);
const PRIORITIES = new Set(["Blocking", "Important", "Nice to know"]);
const CHANGE_KINDS = new Set(["conflict", "new", "changed", "possible"]);

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
const isStr = (value: unknown): value is string => typeof value === "string";
const isNum = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

export function stringRecord(value: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!isRecord(value)) return out;
  for (const [key, item] of Object.entries(value)) {
    if (!UNSAFE_KEYS.has(key) && isStr(item)) out[key] = item;
  }
  return out;
}

export function boolRecord(value: unknown): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  if (!isRecord(value)) return out;
  for (const [key, item] of Object.entries(value)) {
    if (!UNSAFE_KEYS.has(key) && typeof item === "boolean") out[key] = item;
  }
  return out;
}

export function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter(isStr) : [];
}

export function projectTypeOrUndefined(value: unknown): ProjectType | undefined {
  return PROJECT_TYPES.includes(value as ProjectType)
    ? (value as ProjectType)
    : undefined;
}

function idTextList<T extends { id: string; text: string }>(value: unknown): T[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => isRecord(item) && isStr(item.id) && isStr(item.text))
    .map((item) => ({ id: item.id, text: item.text }) as T);
}

export const sanitizeChecklist = (value: unknown): CustomChecklistEntry[] =>
  idTextList<CustomChecklistEntry>(value);
export const sanitizeCustomQuestions = (value: unknown): CustomQuestion[] =>
  idTextList<CustomQuestion>(value);

/** Question lists are checked with the same rules a link is, so a stored link can never be one the client page would refuse. */
function sanitizeQuestions(value: unknown): LinkQuestion[] | null {
  const checked = validateLinkPayload({
    v: 1,
    id: "STORED00",
    sv: 1,
    q: value,
    part: [1, 1],
    h: "stored",
  });
  return checked.ok ? checked.payload.q : null;
}

export function sanitizeIssuedLinks(value: unknown): SavedIssuedLink[] {
  if (!Array.isArray(value)) return [];
  const out: SavedIssuedLink[] = [];
  for (const item of value) {
    if (!isRecord(item) || !isStr(item.id) || !isStr(item.hash)) continue;
    const questions = sanitizeQuestions(item.questions);
    if (!questions) continue;
    out.push({
      id: item.id,
      hash: item.hash,
      questions,
      createdAt: isStr(item.createdAt) ? item.createdAt : new Date(0).toISOString(),
    });
  }
  return out;
}

export function sanitizeReplies(value: unknown): SavedReply[] {
  if (!Array.isArray(value)) return [];
  const out: SavedReply[] = [];
  for (const item of value) {
    if (!isRecord(item) || !isStr(item.fingerprint)) continue;
    const reply = validateReplyPayload(item.reply);
    const questions = sanitizeQuestions(item.questions);
    if (reply.ok && questions) out.push({ fingerprint: item.fingerprint, reply: reply.payload, questions });
  }
  return out;
}

function isFinding(value: unknown): value is Finding {
  return (
    isRecord(value) &&
    isStr(value.id) &&
    LABELS.has(value.label as string) &&
    isStr(value.topic) &&
    (value.polarity === "include" || value.polarity === "exclude") &&
    isStr(value.quote) &&
    isNum(value.start) &&
    isNum(value.end) &&
    isStr(value.source) &&
    Array.isArray(value.related) &&
    isStr(value.reason) &&
    PRIORITIES.has(value.priority as string) &&
    isStr(value.ruleId) &&
    typeof value.verified === "boolean" &&
    isStr(value.category)
  );
}

function isBriefField(value: unknown): value is BriefField {
  return (
    isRecord(value) &&
    isStr(value.key) &&
    isStr(value.label) &&
    isStr(value.value) &&
    (value.status === "confirmed" || value.status === "tbc") &&
    Array.isArray(value.sourceFindingIds)
  );
}

function isEvidence(value: unknown): boolean {
  return (
    isRecord(value) &&
    isStr(value.source) &&
    isStr(value.quote) &&
    isNum(value.start) &&
    isNum(value.end)
  );
}

function isSubject(value: unknown): boolean {
  return (
    isRecord(value) &&
    isStr(value.subject) &&
    isStr(value.type) &&
    isRecord(value.value) &&
    isStr(value.label) &&
    isEvidence(value.evidence)
  );
}

function isVersion(value: unknown): value is LockedVersion {
  return (
    isRecord(value) &&
    isNum(value.version) &&
    isStr(value.id) &&
    isStr(value.lockedAt) &&
    Array.isArray(value.brief) &&
    value.brief.every(isBriefField) &&
    Array.isArray(value.findings) &&
    value.findings.every(isFinding) &&
    Array.isArray(value.subjects) &&
    value.subjects.every(isSubject) &&
    Array.isArray(value.openTopics) &&
    value.openTopics.every(isStr) &&
    isRecord(value.sources) &&
    Object.values(value.sources).every(isStr) &&
    Array.isArray(value.history)
  );
}

export function sanitizeVersions(value: unknown): LockedVersion[] {
  return Array.isArray(value) ? value.filter(isVersion) : [];
}

function isChangeItem(value: unknown): value is ChangeItem {
  return (
    isRecord(value) &&
    isStr(value.id) &&
    CHANGE_KINDS.has(value.kind as string) &&
    isStr(value.subject) &&
    isStr(value.label) &&
    isRecord(value.later) &&
    isEvidence(value.later.evidence) &&
    isStr(value.later.sourceText) &&
    (value.locked === undefined ||
      (isRecord(value.locked) &&
        isEvidence(value.locked.evidence) &&
        isStr(value.locked.sourceText))) &&
    isStr(value.summary) &&
    isStr(value.draftQuestion)
  );
}

export function sanitizeParked(value: unknown): ChangeItem[] {
  return Array.isArray(value) ? value.filter(isChangeItem) : [];
}

/** Older saves kept a merged result. It is rendered directly, so it is dropped unless every part of it has the right shape. */
export function sanitizeMergedResult(value: unknown): AnalysisResult | null {
  if (!isRecord(value)) return null;
  const projectType = value.projectType;
  const ok =
    isStr(value.input) &&
    isRecord(projectType) &&
    PROJECT_TYPES.includes(projectType.type as ProjectType) &&
    isRecord(projectType.scores) &&
    typeof projectType.overridden === "boolean" &&
    Array.isArray(value.findings) &&
    value.findings.every(isFinding) &&
    Array.isArray(value.brief) &&
    value.brief.every(isBriefField) &&
    Array.isArray(value.checklist) &&
    value.checklist.every(
      (c) => isRecord(c) && isStr(c.id) && isStr(c.text) && isStr(c.sourceFindingId),
    ) &&
    Array.isArray(value.questions) &&
    value.questions.every(
      (q) =>
        isRecord(q) &&
        isStr(q.id) &&
        isStr(q.text) &&
        isStr(q.topic) &&
        isStr(q.findingId) &&
        PRIORITIES.has(q.priority as string),
    ) &&
    Array.isArray(value.notices) &&
    value.notices.every((n) => isRecord(n) && isStr(n.code) && isStr(n.message)) &&
    isRecord(value.guard) &&
    isNum(value.guard.total) &&
    isNum(value.guard.verified) &&
    isNum(value.guard.failed) &&
    isStr(value.engineVersion) &&
    isStr(value.rulesVersion);
  return ok ? (value as unknown as AnalysisResult) : null;
}
