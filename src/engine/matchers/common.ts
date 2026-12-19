import { findingId, missingId } from '../ids';
import { compilePattern, expectArray, expectRecord, expectString } from '../rules';
import type { Category, Evidence, Finding, Priority } from '../types';

/** Builds a Finding with sensible defaults; callers only set what differs from them. */
export function makeFinding(partial: {
  ruleId: string;
  label: Finding['label'];
  category: Category;
  topic: string;
  priority: Priority;
  reason: string;
  quote?: string;
  start?: number;
  end?: number;
  polarity?: Finding['polarity'];
  value?: string;
  question?: string;
  related?: Evidence[];
}): Finding {
  const start = partial.start ?? -1;
  const quote = partial.quote ?? '';
  return {
    id: start >= 0 ? findingId(partial.ruleId, start) : missingId(partial.topic),
    label: partial.label,
    category: partial.category,
    topic: partial.topic,
    polarity: partial.polarity ?? 'include',
    value: partial.value,
    quote,
    start,
    end: partial.end ?? -1,
    source: 'original',
    related: partial.related ?? [],
    reason: partial.reason,
    priority: partial.priority,
    question: partial.question,
    ruleId: partial.ruleId,
    verified: false,
  };
}

/** Loads a JSON module already imported by the caller, failing fast with a useful location. */
export function asRecord(raw: unknown, where: string): Record<string, unknown> {
  return expectRecord(raw, where);
}
export function asArray(raw: unknown, where: string): unknown[] {
  return expectArray(raw, where);
}
export function asString(raw: unknown, where: string): string {
  return expectString(raw, where);
}

/** Compiles every pattern string in `patterns` into one alternation RegExp with the engine's flags. */
export function compileAlternation(patterns: string[], where: string): RegExp {
  const source = patterns.map((pattern) => `(?:${pattern})`).join('|');
  return compilePattern(source, where);
}

/** True when `[start, end)` overlaps any span in `spans`. */
export function overlapsAny(start: number, end: number, spans: readonly { start: number; end: number }[]): boolean {
  return spans.some((span) => start < span.end && span.start < end);
}

/** The segment (if any) that fully contains the span `[start, end)`. */
export function segmentContaining<T extends { start: number; end: number }>(
  span: { start: number; end: number },
  segments: readonly T[],
): T | undefined {
  // Segments are sorted and never overlap, so binary-search the last one that starts at or before the span.
  let lo = 0;
  let hi = segments.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const candidate = segments[mid];
    if (candidate !== undefined && candidate.start <= span.start) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  const segment = found >= 0 ? segments[found] : undefined;
  return segment !== undefined && span.end <= segment.end ? segment : undefined;
}

const AND = /\band\b/giu;
const OR = /\bor\b/giu;

/** Whether the literal word "or" (not "and") appears between two offsets, used for A-or-B conflicts. */
export function hasOrBetween(text: string, from: number, to: number): boolean {
  if (from >= to) return false;
  const between = text.slice(from, to);
  OR.lastIndex = 0;
  return OR.test(between);
}

export function hasAndBetween(text: string, from: number, to: number): boolean {
  if (from >= to) return false;
  const between = text.slice(from, to);
  AND.lastIndex = 0;
  return AND.test(between);
}

/** Number words one to twenty, lower-case, for quantity and duration matchers. */
export const NUMBER_WORDS: Readonly<Record<string, number>> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
};

/** Parses "5" or "five" (any case) to a number, or undefined if it is neither. */
export function parseNumberWord(raw: string): number | undefined {
  const trimmed = raw.trim().replace(/,/g, '');
  if (/^\d+$/.test(trimmed)) return Number.parseInt(trimmed, 10);
  return NUMBER_WORDS[trimmed.toLowerCase()];
}
