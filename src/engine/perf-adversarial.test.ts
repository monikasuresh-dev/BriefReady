import { describe, expect, it } from 'vitest';
import { analyze } from './index';
import { findAll, MAX_MATCHES_PER_PATTERN } from './rules';

// Each of these used to take between 8 and 38 seconds (the cost grew with the square of the length).
// They now take a fraction of a second, so the limit is generous enough for a slow CI machine.
const LIMIT_MS = 2_500;
const FIFTY_K = 50_000;
const fill = (unit: string): string => unit.repeat(Math.ceil(FIFTY_K / unit.length)).slice(0, FIFTY_K);

const ADVERSARIAL: [string, string][] = [
  ['digits and commas', fill('1,')],
  ['one very long number', fill('1234567890')],
  ['short amounts', fill('5k ')],
  ['currency amounts', fill('$1 ')],
  ['rupee amounts', fill('rs 5 ')],
  ['ranges', fill('1k-2k ')],
  ['dates', fill('Jan 1 ')],
  ['numeric dates', fill('1/2/2027 ')],
  ['numbers with full stops', fill('1.')],
  ['repeated negation', fill('no ')],
  ['repeated sentences', fill('a. ')],
];

describe('the engine stays fast on hostile input', () => {
  for (const [label, text] of ADVERSARIAL) {
    it(`reviews 50,000 characters of ${label} in well under ${LIMIT_MS} ms`, () => {
      const start = performance.now();
      const result = analyze(text);
      const elapsed = performance.now() - start;
      expect(elapsed).toBeLessThan(LIMIT_MS);
      expect(result.input.length).toBeLessThanOrEqual(FIFTY_K);
    });
  }

  it('returns at most MAX_MATCHES_PER_PATTERN matches for one pattern', () => {
    const matches = findAll(/a/g, 'a'.repeat(MAX_MATCHES_PER_PATTERN + 500));
    expect(matches).toHaveLength(MAX_MATCHES_PER_PATTERN);
  });

  it('still reads amounts and dates in an ordinary request', () => {
    const result = analyze(
      'We need a website for our bakery. Budget is around 80k rupees and we want it live by 15 March 2027.',
    );
    const topics = result.findings.map((f) => f.topic);
    expect(topics).toContain('budget');
    expect(topics).toContain('deadline');
  });

  it('is identical on repeated runs (no clock or randomness)', () => {
    const text = 'Budget 5k. Budget 6k. Need it by 1 Jan 2027. 1,1,1,1.';
    expect(JSON.stringify(analyze(text))).toBe(JSON.stringify(analyze(text)));
  });
});
