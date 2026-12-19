import abbreviationData from '../rules/abbreviations.json';
import { isSpaceCode } from './normalize';
import { expectArray, expectRecord, expectString } from './rules';

export type SegmentKind = 'sentence' | 'phrase' | 'bullet';
export interface Segment {
  start: number;
  end: number;
  kind: SegmentKind;
}

function loadList(raw: unknown, key: string): Set<string> {
  const data = expectRecord(raw, 'abbreviations.json');
  return new Set(
    expectArray(data[key], `abbreviations.json ${key}`).map((item) => expectString(item, key).toLowerCase()),
  );
}

const ABBREVIATIONS = loadList(abbreviationData, 'abbreviations');
const MAY_END_SENTENCE = loadList(abbreviationData, 'mayEndSentence');

// Longest entry in abbreviations.json is 7 characters; leave room for an opening quote or bracket.
const MAX_ABBREVIATION_LENGTH = 12;

const SEMICOLON = 59;
const DOT = 46;

function isLineBreak(code: number): boolean {
  return code === 10 || code === 13 || code === 0x2028 || code === 0x2029;
}

function isTerminator(code: number): boolean {
  return code === DOT || code === 33 || code === 63 || code === 0x2026;
}

// Closing quotes and brackets may follow a full stop: He said "go." Then...
function isCloser(code: number): boolean {
  return code === 34 || code === 39 || code === 41 || code === 93 || code === 0x201d || code === 0x2019;
}

function skipSpaces(text: string, from: number, to: number): number {
  let i = from;
  while (i < to && isSpaceCode(text.charCodeAt(i))) i++;
  return i;
}

const BULLET_CHARS = new Set([45, 42, 0x2022, 0x25aa, 0x25e6, 0x2023, 0x2013, 0x2014]);

/** Returns the end of a bullet or list marker at `a` ("-", "*", "•", "1.", "2)"), or `a` if there is none. */
function bulletMarkerEnd(text: string, a: number, b: number): number {
  const first = text.charCodeAt(a);
  if (BULLET_CHARS.has(first)) return a + 1 < b && isSpaceCode(text.charCodeAt(a + 1)) ? a + 1 : a;
  let i = a;
  while (i < b && i - a < 3 && text.charCodeAt(i) >= 48 && text.charCodeAt(i) <= 57) i++;
  if (i === a || i >= b) return a;
  const mark = text.charCodeAt(i);
  const isMark = mark === DOT || mark === 41;
  return isMark && i + 1 < b && isSpaceCode(text.charCodeAt(i + 1)) ? i + 1 : a;
}

// True when the full stop at `dot` ends an abbreviation such as "e.g." or "vs." rather than a sentence.
function endsAbbreviation(text: string, dot: number, after: number, limit: number): boolean {
  let s = dot;
  while (s > 0 && dot - s < MAX_ABBREVIATION_LENGTH && !isSpaceCode(text.charCodeAt(s - 1))) s--;
  // A longer run of characters with no space is not an abbreviation (and scanning it would be quadratic).
  if (s > 0 && !isSpaceCode(text.charCodeAt(s - 1))) return false;
  let word = text.slice(s, dot + 1).toLowerCase();
  while (word.length > 0 && '("\'\u201c\u2018['.includes(word.charAt(0))) word = word.slice(1);
  if (!ABBREVIATIONS.has(word)) return false;
  if (!MAY_END_SENTENCE.has(word)) return true;
  const next = skipSpaces(text, after, limit);
  if (next >= limit) return false;
  const char = text.charAt(next);
  const startsSentence = char.toLowerCase() !== char.toUpperCase() && char === char.toUpperCase();
  return !startsSentence;
}

// "2." at the start of a piece is an inline list number, not the end of a sentence.
function isListNumber(text: string, pieceStart: number, dot: number): boolean {
  if (dot === pieceStart || dot - pieceStart > 3) return false;
  for (let i = pieceStart; i < dot; i++) {
    const code = text.charCodeAt(i);
    if (code < 48 || code > 57) return false;
  }
  return true;
}

function segmentLine(text: string, from: number, to: number, out: Segment[]): void {
  const a = skipSpaces(text, from, to);
  let b = to;
  while (b > a && isSpaceCode(text.charCodeAt(b - 1))) b--;
  if (a >= b) return;

  const markerEnd = bulletMarkerEnd(text, a, b);
  let first = true;
  let pieceStart = a;
  const push = (end: number, kind: SegmentKind): void => {
    out.push({ start: pieceStart, end, kind: first && markerEnd > a ? 'bullet' : kind });
    first = false;
  };

  let i = markerEnd > a ? markerEnd : a;
  while (i < b) {
    const code = text.charCodeAt(i);
    if (code === SEMICOLON) {
      push(i + 1, 'phrase');
      pieceStart = i = skipSpaces(text, i + 1, b);
      continue;
    }
    if (!isTerminator(code)) {
      i++;
      continue;
    }
    let run = i + 1;
    while (run < b && isTerminator(text.charCodeAt(run))) run++;
    let end = run;
    while (end < b && isCloser(text.charCodeAt(end))) end++;
    const atBoundary = end >= b || isSpaceCode(text.charCodeAt(end));
    const single = code === DOT && run === i + 1;
    const notAnEnd = single && (endsAbbreviation(text, i, end, b) || isListNumber(text, pieceStart, i));
    if (atBoundary && !notAnEnd) {
      push(end, 'sentence');
      pieceStart = i = skipSpaces(text, end, b);
    } else {
      i = run;
    }
  }
  if (pieceStart < b) push(b, 'sentence');
}

/**
 * Splits text into sentences, phrases and bullets with offsets in the ORIGINAL string.
 * Items are sorted, never overlap, never start or end with whitespace, and together cover every
 * non-whitespace character.
 */
export function segment(text: string): Segment[] {
  const out: Segment[] = [];
  let lineStart = 0;
  for (let i = 0; i <= text.length; i++) {
    if (i === text.length || isLineBreak(text.charCodeAt(i))) {
      if (i > lineStart) segmentLine(text, lineStart, i, out);
      lineStart = i + 1;
    }
  }
  return out;
}
