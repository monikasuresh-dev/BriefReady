// @vitest-environment node
import { describe, expect, it } from 'vitest';
import corpusData from '../../../tests/corpus/requests.json';
import { analyze } from '../analyze';
import {
  compareValues,
  hasRelativeTimeframe,
  parseAmount,
  parseDateLike,
  parseDuration,
  parseNumber,
} from './normalise';
import { extractSubjects } from './subjects';

describe('Phase 13: subjects and normalisation', () => {
  const numCases: [string, number | undefined][] = [
    ['5', 5],
    ['five', 5],
    ['5-page', 5],
    ['1,500', 1500],
    ['twenty', 20],
    ['single', 1],
    ['10 pages', 10],
    ['three', 3],
    ['12', 12],
    ['one', 1],
    ['0', 0],
    ['not-a-number', undefined],
  ];
  for (const [input, expected] of numCases) {
    it(`parseNumber("${input}") -> ${expected}`, () => {
      expect(parseNumber(input)).toBe(expected);
    });
  }

  const dateCases: [string, ReturnType<typeof parseDateLike>][] = [
    ['15 January', { type: 'date', kind: 'absolute', day: 15, month: 1, year: undefined }],
    ['15th Jan', { type: 'date', kind: 'absolute', day: 15, month: 1, year: undefined }],
    ['15th of January 2027', { type: 'date', kind: 'absolute', day: 15, month: 1, year: 2027 }],
    ['Jan 15, 2027', { type: 'date', kind: 'absolute', day: 15, month: 1, year: 2027 }],
    ['15/01', { type: 'date', kind: 'absolute', day: 15, month: 1, year: undefined }],
    ['15/01/2027', { type: 'date', kind: 'absolute', day: 15, month: 1, year: 2027 }],
    ['2027-01-15', { type: 'date', kind: 'absolute', day: 15, month: 1, year: 2027 }],
    ['next week', { type: 'date', kind: 'relative', phrase: 'next week' }],
    ['by Friday', { type: 'date', kind: 'relative', phrase: 'by friday' }],
    ['tomorrow', { type: 'date', kind: 'relative', phrase: 'tomorrow' }],
  ];
  for (const [input, expected] of dateCases) {
    it(`parseDateLike("${input}")`, () => {
      expect(parseDateLike(input)).toEqual(expected);
    });
  }

  const durCases: [string, number][] = [
    ['2 minutes', 120],
    ['60-second', 60],
    ['1 hour', 3600],
    ['30 secs', 30],
    ['5 mins', 300],
  ];
  for (const [input, seconds] of durCases) {
    it(`parseDuration("${input}") -> ${seconds}s`, () => {
      expect(parseDuration(input)).toEqual({ type: 'duration', seconds });
    });
  }

  const amtCases: [string, string, number][] = [
    ['$500', 'USD', 500],
    ['500 USD', 'USD', 500],
    ['₹5,000', 'INR', 5000],
    ['5000 rupees', 'INR', 5000],
    ['€1200', 'EUR', 1200],
    ['£800', 'GBP', 800],
  ];
  for (const [input, currency, amount] of amtCases) {
    it(`parseAmount("${input}") -> ${currency} ${amount}`, () => {
      expect(parseAmount(input)).toEqual({ type: 'amount', currency, amount });
    });
  }

  it('compareValues covers all outcomes', () => {
    expect(compareValues({ type: 'number', value: 5 }, { type: 'number', value: 5 })).toBe('same');
    expect(compareValues({ type: 'number', value: 5 }, { type: 'number', value: 3 })).toBe('different');
    expect(compareValues({ type: 'number', value: 5 }, { type: 'duration', seconds: 5 })).toBe(
      'incomparable',
    );

    const d1 = parseDateLike('15 January')!;
    const d2 = parseDateLike('15th Jan 2027')!;
    const d3 = parseDateLike('20 February')!;
    const rel = parseDateLike('next week')!;
    const rel2 = parseDateLike('tomorrow')!;

    expect(compareValues(d1, d2)).toBe('same');
    expect(compareValues(d1, d3)).toBe('different');
    expect(compareValues(d1, rel)).toBe('relative-vs-absolute');
    expect(compareValues(rel, rel2)).toBe('incomparable');

    expect(
      compareValues(
        { type: 'amount', currency: 'USD', amount: 500 },
        { type: 'amount', currency: 'INR', amount: 500 },
      ),
    ).toBe('incomparable');
    expect(compareValues({ type: 'boolean', value: true }, { type: 'boolean', value: false })).toBe(
      'different',
    );
    expect(compareValues({ type: 'enum', value: 'ios' }, { type: 'enum', value: 'ios' })).toBe('same');
  });

  it.each([
    ['6 weeks', true],
    ['next Friday', true],
    ['15 page', false],
    ['plain project notes', false],
  ])('hasRelativeTimeframe("%s") -> %s', (input, expected) => {
    expect(hasRelativeTimeframe(input)).toBe(expected);
  });

  it('analyze() accepts sourceId later:<n> and guard verifies against that message', () => {
    const res = analyze('Actually I want 3 pages.', { source: 'later:1' });
    expect(res.guard.failed).toBe(0);
    const pages = res.findings.find((f) => f.topic === 'pages');
    expect(pages?.source).toBe('later:1');
    expect(pages?.verified).toBe(true);
    const { subjects } = extractSubjects(res.findings);
    expect(subjects.find((s) => s.subject === 'pages')?.value).toEqual({ type: 'number', value: 3 });
  });

  it('extractSubjects runs on all corpus requests without throwing', () => {
    for (const req of corpusData.requests) {
      const res = analyze(req.text);
      const { subjects } = extractSubjects(res.findings);
      for (const s of subjects) {
        expect(res.input.slice(s.evidence.start, s.evidence.end)).toBe(s.evidence.quote);
      }
    }
  });
});
