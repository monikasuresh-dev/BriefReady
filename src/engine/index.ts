// Public surface of the analysis engine (pure TypeScript, invariant I9).
export { analyze, DEFAULT_MAX_LENGTH } from './analyze';
export { verifyFindings, UNVERIFIED_NOTE } from './guard';
export { findingId, missingId, compareFindings } from './ids';
export { foldForMatching, isWordChar, isSpaceCode, tokenize } from './normalize';
export type { Token } from './normalize';
export { segment } from './segment';
export type { Segment, SegmentKind } from './segment';
export { languageNotices } from './language';
export { detectProjectType } from './projectType';
export { toMarkdown, toPlainText, questionsToText, markdownInline, oneLine } from './generate/markdown';
export type { ExportExtras } from './generate/markdown';
export * from './types';
