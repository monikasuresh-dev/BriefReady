import type { Span } from './types';

// Space-like code units: ASCII controls and space, NBSP, Unicode spaces, line separators and the
// zero-width characters that fold to a space. Segmentation and the tests share this one definition.
export function isSpaceCode(code: number): boolean {
  return (
    code <= 32 ||
    code === 0x85 ||
    code === 0xa0 ||
    code === 0xad ||
    code === 0x1680 ||
    (code >= 0x2000 && code <= 0x200d) ||
    code === 0x2028 ||
    code === 0x2029 ||
    code === 0x202f ||
    code === 0x205f ||
    code === 0x2060 ||
    code === 0x3000 ||
    code === 0xfeff
  );
}

// Every replacement below is exactly one UTF-16 code unit, so the output has the SAME LENGTH as the
// input and every offset found in the folded text is valid in the original (I2).
// String.prototype.normalize is never used because it can change length.
const SINGLE_QUOTES = /[\u2018\u2019\u201A\u201B\u2032]/g;
const DOUBLE_QUOTES = /[\u201C\u201D\u201E\u201F\u2033]/g;
const SPACES = /[\u00A0\u1680\u2000-\u200D\u202F\u205F\u2060\u3000\uFEFF\u00AD]/g;

export function foldForMatching(text: string): string {
  return text.replace(SINGLE_QUOTES, "'").replace(DOUBLE_QUOTES, '"').replace(SPACES, ' ');
}

export function isWordChar(char: string): boolean {
  return /^[\p{L}\p{N}\p{M}_]$/u.test(char);
}

export interface Token extends Span {
  text: string;
}

/** Word tokens with their offsets. Apostrophes and hyphens between letters stay inside a token. */
export function tokenize(text: string): Token[] {
  const pattern = /[\p{L}\p{N}\p{M}_]+(?:['\u2019-][\p{L}\p{N}\p{M}_]+)*/gu;
  const tokens: Token[] = [];
  for (const match of text.matchAll(pattern)) {
    tokens.push({ text: match[0], start: match.index, end: match.index + match[0].length });
  }
  return tokens;
}
