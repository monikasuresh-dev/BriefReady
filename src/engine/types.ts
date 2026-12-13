// The engine contract (A5). Field names are fixed: other phases, the worker and the extension rely on them.
export const ENGINE_VERSION = '0.1.0';
export const RULES_VERSION = '0.1.0';

export type Label = 'Confirmed' | 'Unclear' | 'Missing';
export type Priority = 'Blocking' | 'Important' | 'Nice to know';
export type Category =
  'deliverable' | 'feature' | 'constraint' | 'date' | 'responsibility' | 'style' | 'decision';
export type ProjectType = 'website' | 'app' | 'branding' | 'video' | 'writing' | 'general';

export const PROJECT_TYPES: readonly ProjectType[] = [
  'website',
  'app',
  'branding',
  'video',
  'writing',
  'general',
];

// Where a quote lives: the pasted request, a client reply (Round 3) or a later message (Round 3).
export type SourceId = 'original' | `reply:${string}` | `later:${number}`;
export interface Evidence {
  source: SourceId;
  quote: string;
  start: number;
  end: number;
}

/** A half-open range [start, end) of UTF-16 code units in the original text. */
export interface Span {
  start: number;
  end: number;
}

export interface Finding {
  id: string; // deterministic: `${ruleId}@${start}` or `missing:${topic}`
  label: Label;
  category: Category;
  topic: string; // decision or subject key from rule data: 'pages', 'deadline', 'login', ...
  polarity: 'include' | 'exclude'; // 'no login needed' is an 'exclude' constraint, not a feature
  value?: string; // canonical value taken from rule data only, never free text
  quote: string;
  start: number;
  end: number; // '' / -1 / -1 for Missing
  source: SourceId;
  related: Evidence[]; // extra quotes, e.g. the long feature list behind a 'simple' conflict
  reason: string; // plain language
  priority: Priority;
  question?: string; // plain-language client question that would settle it
  ruleId: string;
  verified: boolean; // set only by the guard
}

export interface BriefField {
  key: string;
  label: string;
  value: string;
  status: 'confirmed' | 'tbc';
  sourceFindingIds: string[];
}
export interface ChecklistItem {
  id: string;
  text: string;
  sourceFindingId: string;
} // ticked state lives in the store
export interface Question {
  id: string;
  priority: Priority;
  text: string;
  topic: string;
  findingId: string;
}
export interface Notice {
  code: 'too-short' | 'unsupported-language' | 'truncated' | 'general-checklist';
  message: string;
}

export interface GuardStats {
  total: number;
  verified: number;
  failed: number;
}

export interface AnalysisResult {
  input: string;
  projectType: { type: ProjectType; scores: Record<ProjectType, number>; overridden: boolean };
  findings: Finding[]; // sorted by start (Missing last), then ruleId
  brief: BriefField[];
  checklist: ChecklistItem[];
  questions: Question[];
  notices: Notice[];
  guard: GuardStats;
  engineVersion: string;
  rulesVersion: string;
}

export interface AnalyzeOptions {
  projectType?: ProjectType;
  maxLength?: number;
  source?: SourceId;
}
