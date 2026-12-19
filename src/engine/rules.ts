import type { Span } from './types';

// Helpers for turning rule data (JSON) into checked values. Every rule file is validated when it loads,
// so a bad pattern fails fast instead of silently matching nothing.

export function expectRecord(value: unknown, where: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${where}: expected an object`);
  }
  return value as Record<string, unknown>;
}

export function expectArray(value: unknown, where: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`${where}: expected an array`);
  return value;
}

export function expectString(value: unknown, where: string): string {
  if (typeof value !== 'string' || value === '') throw new Error(`${where}: expected a non-empty string`);
  return value;
}

export function expectNumber(value: unknown, where: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${where}: expected a number`);
  return value;
}

/** Compiles a pattern from rule data with the engine's fixed flags. Throws if it does not compile. */
export function compilePattern(source: string, where: string): RegExp {
  try {
    return new RegExp(source, 'giu');
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'invalid pattern';
    throw new Error(`${where}: pattern "${source}" does not compile (${reason})`);
  }
}

/**
 * The most matches one pattern may return for one text. Real requests have a handful; this stops
 * a pasted price list or a repeated token from making later steps (which compare every match with
 * every earlier one) take quadratic time. It is a count, not a clock, so results stay deterministic (I3).
 */
export const MAX_MATCHES_PER_PATTERN = 2_000;

/** Non-empty matches, in order, up to MAX_MATCHES_PER_PATTERN. matchAll clones the regex, so no lastIndex is shared between calls. */
export function findAll(pattern: RegExp, text: string): Span[] {
  const spans: Span[] = [];
  for (const match of text.matchAll(pattern)) {
    if (match[0].length > 0) spans.push({ start: match.index, end: match.index + match[0].length });
    if (spans.length >= MAX_MATCHES_PER_PATTERN) break;
  }
  return spans;
}
