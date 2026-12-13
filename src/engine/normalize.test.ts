// @vitest-environment node
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { foldForMatching, isWordChar, tokenize } from './normalize';

describe('foldForMatching', () => {
  const cases: [string, string, string][] = [
    ['curly single quotes', 'don\u2019t \u2018go\u2019', "don't 'go'"],
    ['curly double quotes', '\u201Cmodern\u201D', '"modern"'],
    ['non-breaking space', 'a\u00A0b', 'a b'],
    ['zero-width space', 'a\u200Bb', 'a b'],
    ['byte order mark', '\uFEFFHi', ' Hi'],
    ['plain text', 'Build a website.', 'Build a website.'],
  ];
  it.each(cases)('folds %s', (_name, input, expected) => {
    expect(foldForMatching(input)).toBe(expected);
  });

  it('keeps the same length for emoji and CRLF', () => {
    const text = 'a\r\nb \u{1F600} \u201Cq\u201D\u00A0z';
    expect(foldForMatching(text).length).toBe(text.length);
  });

  it('keeps the same length for 10,000 arbitrary strings, including lone surrogates', () => {
    fc.assert(
      fc.property(fc.string({ unit: 'binary', maxLength: 60 }), (text) => {
        expect(foldForMatching(text).length).toBe(text.length);
      }),
      { numRuns: 10_000 },
    );
  });

  it('keeps the same length for strings built from the awkward characters', () => {
    const pieces = [
      'a',
      ' ',
      '\r\n',
      '\u{1F600}',
      '\u00A0',
      '\u200B',
      '\u201C',
      '\u201D',
      '\u2019',
      'e\u0301',
      '\u0BA4',
    ];
    fc.assert(
      fc.property(fc.array(fc.constantFrom(...pieces), { maxLength: 40 }), (parts) => {
        const text = parts.join('');
        expect(foldForMatching(text).length).toBe(text.length);
      }),
      { numRuns: 2_000 },
    );
  });
});

describe('tokenize and isWordChar', () => {
  it('returns tokens whose offsets point at the same text in the original', () => {
    const text = "We don't need a user-friendly site \u{1F600} in 5 days.";
    const tokens = tokenize(text);
    expect(tokens.map((t) => t.text)).toEqual([
      'We',
      "don't",
      'need',
      'a',
      'user-friendly',
      'site',
      'in',
      '5',
      'days',
    ]);
    for (const token of tokens) expect(text.slice(token.start, token.end)).toBe(token.text);
  });
  it('treats letters, digits and marks as word characters, and punctuation as not', () => {
    expect(isWordChar('a')).toBe(true);
    expect(isWordChar('7')).toBe(true);
    expect(isWordChar('\u0BA4')).toBe(true);
    expect(isWordChar('.')).toBe(false);
    expect(isWordChar(' ')).toBe(false);
  });
});
