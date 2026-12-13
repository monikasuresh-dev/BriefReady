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

/** All non-empty matches, in order. matchAll clones the regex, so no lastIndex is shared between calls. */
export function findAll(pattern: RegExp, text: string): Span[] {
  const spans: Span[] = [];
  for (const match of text.matchAll(pattern)) {
    if (match[0].length > 0) spans.push({ start: match.index, end: match.index + match[0].length });
  }
  return spans;
}
