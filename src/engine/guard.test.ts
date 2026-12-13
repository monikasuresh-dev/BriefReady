// @vitest-environment node
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { makeFinding, quoteAt } from '../../tests/helpers/findings';
import { UNVERIFIED_NOTE, verifyFindings } from './guard';
import type { Finding } from './types';

const TEXT = 'Build a modern website quickly.';
const sources = { original: TEXT };
const WEBSITE = TEXT.indexOf('website');

function check(finding: Finding) {
  return verifyFindings(sources, [finding]);
}

describe('quote guard (I2)', () => {
  it('verifies a quote that sits exactly at its recorded position', () => {
    const { findings, guard } = check(quoteAt(TEXT, WEBSITE, WEBSITE + 7));
    expect(findings[0]?.verified).toBe(true);
    expect(findings[0]?.label).toBe('Confirmed');
    expect(guard).toEqual({ total: 1, verified: 1, failed: 0 });
  });

  const failing: [string, Finding][] = [
    ['off by one at the start', makeFinding({ quote: 'website', start: WEBSITE + 1, end: WEBSITE + 8 })],
    ['off by one at the end', makeFinding({ quote: 'website', start: WEBSITE, end: WEBSITE + 6 })],
    ['a different case', makeFinding({ quote: 'Website', start: WEBSITE, end: WEBSITE + 7 })],
    ['the wrong text', makeFinding({ quote: 'webshop', start: WEBSITE, end: WEBSITE + 7 })],
    ['an end past the text', makeFinding({ quote: 'x', start: TEXT.length, end: TEXT.length + 1 })],
    ['a negative start', makeFinding({ quote: 'B', start: -1, end: 0 })],
    ['an end before the start', makeFinding({ quote: 'web', start: 10, end: 5 })],
    ['a fractional offset', makeFinding({ quote: 'web', start: 1.5, end: 4.5 })],
    ['an empty quote', makeFinding({ quote: '', start: 0, end: 0 })],
    ['an unknown source', makeFinding({ source: 'later:3' })],
  ];

  it.each(failing)('rejects %s and downgrades Confirmed to Unclear', (_name, finding) => {
    const { findings, guard } = check(finding);
    expect(findings[0]?.verified).toBe(false);
    expect(findings[0]?.label).toBe('Unclear');
    expect(findings[0]?.reason).toContain(UNVERIFIED_NOTE);
    expect(guard).toEqual({ total: 1, verified: 0, failed: 1 });
  });

  it('keeps an Unclear finding Unclear when it fails, and marks it unverified', () => {
    const { findings } = check(makeFinding({ label: 'Unclear', quote: 'nope', start: 0, end: 4 }));
    expect(findings[0]).toMatchObject({ label: 'Unclear', verified: false });
    expect(findings[0]?.reason).not.toContain(UNVERIFIED_NOTE);
  });

  it('does not add the note twice when the guard runs twice', () => {
    const bad = makeFinding({ quote: 'nope', start: 0, end: 4 });
    const once = check(bad).findings[0] as Finding;
    const twice = check(once).findings[0] as Finding;
    expect(twice.reason.split(UNVERIFIED_NOTE).length - 1).toBe(1);
  });

  it('fails a Confirmed finding whose related evidence is wrong', () => {
    const related = [{ source: 'original' as const, quote: 'quickly', start: 0, end: 7 }];
    const { findings } = check(quoteAt(TEXT, WEBSITE, WEBSITE + 7, { related }));
    expect(findings[0]).toMatchObject({ verified: false, label: 'Unclear' });
  });

  it('passes when every related quote is genuine', () => {
    const q = TEXT.indexOf('quickly');
    const related = [{ source: 'original' as const, quote: 'quickly', start: q, end: q + 7 }];
    expect(check(quoteAt(TEXT, WEBSITE, WEBSITE + 7, { related })).findings[0]?.verified).toBe(true);
  });

  it('verifies against the right source text', () => {
    const multi = { original: TEXT, 'later:1': 'Actually five pages.' } as const;
    const later = makeFinding({ source: 'later:1', quote: 'five', start: 9, end: 13 });
    expect(verifyFindings(multi, [later]).findings[0]?.verified).toBe(true);
  });

  describe('Missing findings', () => {
    it('are verified only with an empty quote and -1 offsets', () => {
      const ok = makeFinding({ label: 'Missing', quote: '', start: -1, end: -1 });
      expect(check(ok).findings[0]?.verified).toBe(true);
    });
    it.each([
      ['a quote', { quote: 'x', start: -1, end: -1 }],
      ['a real offset', { quote: '', start: 0, end: 0 }],
    ])('are unverified with %s, and stay Missing', (_name, patch) => {
      const { findings } = check(makeFinding({ label: 'Missing', ...patch }));
      expect(findings[0]).toMatchObject({ verified: false, label: 'Missing' });
    });
  });

  it('ignores a verified flag that arrives from earlier code (the guard never trusts it)', () => {
    const lie = makeFinding({ verified: true, quote: 'nope', start: 0, end: 4 });
    expect(check(lie).findings[0]?.verified).toBe(false);
  });

  it('does not mutate its input', () => {
    const input = makeFinding({ quote: 'nope', start: 0, end: 4 });
    const copy = structuredClone(input);
    check(input);
    expect(input).toEqual(copy);
  });

  // The corruption test: shift a genuine finding by one position and the guard must catch it.
  it('catches a deliberately corrupted start offset', () => {
    const genuine = quoteAt(TEXT, WEBSITE, WEBSITE + 7);
    expect(check(genuine).findings[0]?.verified).toBe(true);
    const corrupted: Finding = { ...genuine, start: genuine.start + 1 };
    const result = check(corrupted);
    expect(result.findings[0]).toMatchObject({ verified: false, label: 'Unclear' });
    expect(result.guard.failed).toBe(1);
  });

  it('fuzz: any quote cut from the text verifies; the same quote shifted by one verifies only if the text agrees', () => {
    fc.assert(
      fc.property(fc.string({ unit: 'grapheme', maxLength: 80 }), fc.nat(120), fc.nat(40), (text, a, len) => {
        const start = Math.min(a, text.length);
        const end = Math.min(start + len + 1, text.length);
        fc.pre(end > start);
        const quote = text.slice(start, end);
        const good = verifyFindings({ original: text }, [makeFinding({ quote, start, end })]);
        expect(good.findings[0]?.verified).toBe(true);
        const shifted = verifyFindings({ original: text }, [
          makeFinding({ quote, start: start + 1, end: end + 1 }),
        ]);
        const agrees = end + 1 <= text.length && text.slice(start + 1, end + 1) === quote;
        expect(shifted.findings[0]?.verified).toBe(agrees);
      }),
      { numRuns: 500 },
    );
  });
});
