import type { AnalysisResult, ProjectType } from "../engine";
import type { ChangeItem } from "../engine/scope/diff";
import type { LockedVersion } from "../engine/scope/lock";
import type { LinkQuestion, ReplyPayload } from "../link/payload";
import {
  boolRecord,
  isRecord,
  projectTypeOrUndefined,
  sanitizeChecklist,
  sanitizeCustomQuestions,
  sanitizeIssuedLinks,
  sanitizeMergedResult,
  sanitizeParked,
  sanitizeReplies,
  sanitizeVersions,
  stringList,
  stringRecord,
} from "./sanitize";

export const STORAGE_KEY = "briefready:v1";
export const PROJECTS_STORAGE_KEY = "briefready:projects:v2";

export interface CustomChecklistEntry {
  id: string;
  text: string;
}

export interface SavedIssuedLink {
  id: string;
  hash: string;
  questions: LinkQuestion[];
  createdAt: string;
}

export interface CustomQuestion {
  id: string;
  text: string;
}

/**
 * A client reply that was imported, kept with the questions it answered. The brief is rebuilt from these
 * on top of a fresh review, so changing the project type or fixing a typo never throws client answers away.
 */
export interface SavedReply {
  /** Identifies this exact reply, so the same one pasted twice is skipped but a corrected one is allowed. */
  fingerprint: string;
  reply: ReplyPayload;
  questions: LinkQuestion[];
}

export interface ProjectSession {
  id: string;
  title: string;
  titleEdited: boolean;
  updatedAt: string;
  input: string;
  request: string;
  typeOverride?: ProjectType;
  edits: Record<string, string>;
  ticks: Record<string, boolean>;
  customChecklist: CustomChecklistEntry[];
  questionEdits: Record<string, string>;
  /** Only set by older saves; new imports are kept in `replies`. */
  mergedResult: AnalysisResult | null;
  issuedLinks: SavedIssuedLink[];
  replies: SavedReply[];
  /** Fingerprints of imported replies (older saves held link hashes here; they are harmless). */
  importedHashes: string[];
  askedTopics: string[];
  customQuestions: CustomQuestion[];
  versions: LockedVersion[];
  parkedScopeItems: ChangeItem[];
  mode: "review" | "client-link" | "scope-guard";
}

export interface SavedProjectsStore {
  version: 2;
  activeProjectId: string;
  projects: ProjectSession[];
}

export interface SavedDraft {
  input: string;
  typeOverride?: ProjectType;
  edits: Record<string, string>;
  ticks: Record<string, boolean>;
}

export function deriveProjectTitle(
  requestOrInput: string,
  deliverableValue?: string,
): string {
  const cleanDeliv = (deliverableValue ?? "").trim();
  if (cleanDeliv && cleanDeliv !== "To be confirmed") {
    const cap = cleanDeliv.charAt(0).toUpperCase() + cleanDeliv.slice(1);
    return cap.length > 34 ? `${cap.slice(0, 31)}...` : cap;
  }
  const trimmed = requestOrInput.trim().replace(/\s+/g, " ");
  if (!trimmed) return "New project";
  const words = trimmed.split(" ").slice(0, 5).join(" ");
  return words.length > 34 ? `${words.slice(0, 31)}...` : words;
}

export function createEmptyProject(id: string): ProjectSession {
  return {
    id,
    title: "New project",
    titleEdited: false,
    updatedAt: new Date().toISOString(),
    input: "",
    request: "",
    typeOverride: undefined,
    edits: {},
    ticks: {},
    customChecklist: [],
    questionEdits: {},
    mergedResult: null,
    issuedLinks: [],
    replies: [],
    importedHashes: [],
    askedTopics: [],
    customQuestions: [],
    versions: [],
    parkedScopeItems: [],
    mode: "review",
  };
}

export function loadDraft(): { draft: SavedDraft | null; error: boolean } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { draft: null, error: false };
    const parsed = JSON.parse(raw) as SavedDraft;
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      typeof parsed.input !== "string"
    ) {
      return { draft: null, error: false };
    }
    return { draft: parsed, error: false };
  } catch {
    return { draft: null, error: true };
  }
}

export function saveDraft(draft: SavedDraft): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

function sanitizeProject(raw: unknown): ProjectSession | null {
  if (!isRecord(raw) || typeof raw.id !== "string" || raw.id === "") return null;
  const input = typeof raw.input === "string" ? raw.input : "";
  const request = typeof raw.request === "string" ? raw.request : input;
  const versions = sanitizeVersions(raw.versions);
  const mode =
    raw.mode === "client-link" || raw.mode === "scope-guard" ? raw.mode : "review";
  return {
    id: raw.id,
    title:
      typeof raw.title === "string" && raw.title.trim()
        ? raw.title
        : deriveProjectTitle(request || input),
    titleEdited: raw.titleEdited === true,
    updatedAt:
      typeof raw.updatedAt === "string" ? raw.updatedAt : new Date().toISOString(),
    input,
    request,
    typeOverride: projectTypeOrUndefined(raw.typeOverride),
    edits: stringRecord(raw.edits),
    ticks: boolRecord(raw.ticks),
    customChecklist: sanitizeChecklist(raw.customChecklist),
    questionEdits: stringRecord(raw.questionEdits),
    mergedResult: sanitizeMergedResult(raw.mergedResult),
    issuedLinks: sanitizeIssuedLinks(raw.issuedLinks),
    replies: sanitizeReplies(raw.replies),
    importedHashes: stringList(raw.importedHashes),
    askedTopics: stringList(raw.askedTopics),
    customQuestions: sanitizeCustomQuestions(raw.customQuestions),
    versions,
    parkedScopeItems: sanitizeParked(raw.parkedScopeItems),
    mode: mode === "scope-guard" && versions.length === 0 ? "review" : mode,
  };
}

export function loadProjectsStore(): {
  store: SavedProjectsStore | null;
  error: boolean;
} {
  try {
    const rawV2 = window.localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as SavedProjectsStore;
      if (
        parsed &&
        typeof parsed === "object" &&
        Array.isArray(parsed.projects) &&
        parsed.projects.length > 0
      ) {
        const sanitized = parsed.projects
          .map(sanitizeProject)
          .filter((p): p is ProjectSession => p !== null)
          .filter((p, index, all) => all.findIndex((q) => q.id === p.id) === index);
        if (sanitized.length > 0) {
          const activeExists = sanitized.some(
            (p) => p.id === parsed.activeProjectId,
          );
          return {
            store: {
              version: 2,
              activeProjectId: activeExists
                ? parsed.activeProjectId
                : (sanitized[0]?.id ?? "proj-1"),
              projects: sanitized,
            },
            error: false,
          };
        }
      }
    }

    // Upgrade legacy v1 draft seamlessly if present
    const legacy = loadDraft();
    if (legacy.draft) {
      const migrated: ProjectSession = {
        ...createEmptyProject("proj-1"),
        title: deriveProjectTitle(legacy.draft.input),
        input: legacy.draft.input,
        request: legacy.draft.input,
        typeOverride: legacy.draft.typeOverride,
        edits: legacy.draft.edits ?? {},
        ticks: legacy.draft.ticks ?? {},
      };
      return {
        store: {
          version: 2,
          activeProjectId: migrated.id,
          projects: [migrated],
        },
        error: false,
      };
    }

    return { store: null, error: legacy.error };
  } catch {
    return { store: null, error: true };
  }
}

export function saveProjectsStore(store: SavedProjectsStore): boolean {
  try {
    window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export function clearAllSavedData(): boolean {
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith("briefready:")) keys.push(k);
    }
    for (const k of keys) window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}
