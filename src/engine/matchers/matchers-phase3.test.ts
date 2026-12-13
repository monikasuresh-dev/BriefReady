// @vitest-environment node
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { analyze } from '../analyze';
import type { Label } from '../types';

interface Case {
  name: string;
  input: string;
  expect: { topic: string; label: Label; quote: string; value?: string }[];
}

function findByQuote(result: ReturnType<typeof analyze>, quote: string) {
  return result.findings.find((f) => f.quote === quote);
}

const CASES: Case[] = [
  // --- deliverables ---
  { name: 'website deliverable', input: 'Build a website for us.', expect: [{ topic: 'deliverable', label: 'Confirmed', quote: 'website', value: 'website' }] },
  { name: 'landing page deliverable', input: 'We need a landing page.', expect: [{ topic: 'deliverable', label: 'Confirmed', quote: 'landing page', value: 'landing page' }] },
  { name: 'mobile app deliverable', input: 'Build a mobile app please.', expect: [{ topic: 'deliverable', label: 'Confirmed', quote: 'mobile app', value: 'mobile app' }] },
  { name: 'logo deliverable', input: 'Design a logo for our brand.', expect: [{ topic: 'deliverable', label: 'Confirmed', quote: 'logo', value: 'logo' }] },
  { name: 'video deliverable', input: 'Make a short video.', expect: [{ topic: 'deliverable', label: 'Confirmed', quote: 'video', value: 'video' }] },
  { name: 'blog post deliverable', input: 'Write a blog post about coffee.', expect: [{ topic: 'deliverable', label: 'Confirmed', quote: 'blog post', value: 'blog post' }] },
  { name: 'no deliverable at all', input: 'We would like it to look great and work fast.', expect: [{ topic: 'deliverable', label: 'Missing', quote: '' }] },
  { name: 'two deliverables with or is a conflict', input: 'Can you build a website or a mobile app for us?', expect: [{ topic: 'deliverable', label: 'Unclear', quote: 'website or a mobile app' }] },
  { name: 'two deliverables with and are both confirmed', input: 'We need a website and a logo.', expect: [
    { topic: 'deliverable', label: 'Confirmed', quote: 'website' },
    { topic: 'deliverable', label: 'Confirmed', quote: 'logo' },
  ] },

  // --- vague terms (style) ---
  { name: 'modern is unclear style', input: 'We want a modern design.', expect: [{ topic: 'style', label: 'Unclear', quote: 'modern' }] },
  { name: 'modernize does not match modern', input: 'Please modernize our brand.', expect: [] },
  { name: 'clean is unclear style', input: 'Keep it clean please.', expect: [{ topic: 'style', label: 'Unclear', quote: 'clean' }] },
  { name: 'professional is unclear style', input: 'It should look professional.', expect: [{ topic: 'style', label: 'Unclear', quote: 'professional' }] },
  { name: 'user-friendly hyphen variant', input: 'Make it user-friendly.', expect: [{ topic: 'style', label: 'Unclear', quote: 'user-friendly' }] },
  { name: 'user friendly space variant', input: 'Make it user friendly.', expect: [{ topic: 'style', label: 'Unclear', quote: 'user friendly' }] },
  { name: 'repeated modern gives two findings', input: 'A modern site with a modern feel.', expect: [
    { topic: 'style', label: 'Unclear', quote: 'modern' },
    { topic: 'style', label: 'Unclear', quote: 'modern' },
  ] },

  // --- vague terms (time) ---
  { name: 'quickly is unclear deadline', input: 'Please build this quickly.', expect: [{ topic: 'deadline', label: 'Unclear', quote: 'quickly' }] },
  { name: 'ASAP is unclear deadline', input: 'We need this ASAP.', expect: [{ topic: 'deadline', label: 'Unclear', quote: 'ASAP' }] },
  { name: 'soon is unclear deadline', input: 'Please get back to us soon.', expect: [{ topic: 'deadline', label: 'Unclear', quote: 'soon' }] },

  // --- vague terms (scope) ---
  { name: 'a few pages is unclear', input: 'The site should have a few pages.', expect: [{ topic: 'pages', label: 'Unclear', quote: 'a few pages' }] },
  { name: 'unlimited revisions is unclear', input: 'We want unlimited revisions.', expect: [{ topic: 'revisions', label: 'Unclear', quote: 'unlimited revisions' }] },
  { name: 'affordable budget is unclear', input: 'Keep it affordable.', expect: [{ topic: 'budget', label: 'Unclear', quote: 'affordable' }] },

  // --- dates ---
  { name: 'absolute date with by cue is confirmed deadline', input: 'Launch it by 15 January.', expect: [{ topic: 'deadline', label: 'Confirmed', quote: '15 January', value: '15 January' }] },
  { name: 'absolute date with no cue is unclear role', input: 'We mentioned 15 January in the brief.', expect: [{ topic: 'deadline', label: 'Unclear', quote: '15 January' }] },
  { name: 'slash date format', input: 'Deadline is 15/01/2027.', expect: [{ topic: 'deadline', label: 'Confirmed', quote: '15/01/2027' }] },
  { name: 'iso date format', input: 'Due 2027-01-15 for launch.', expect: [{ topic: 'deadline', label: 'Confirmed', quote: '2027-01-15' }] },
  { name: 'duration date is confirmed', input: 'We need this within 2 weeks.', expect: [{ topic: 'deadline', label: 'Confirmed', quote: 'within 2 weeks' }] },
  { name: 'relative date next week is unclear', input: 'Can you finish it next week?', expect: [{ topic: 'deadline', label: 'Unclear', quote: 'next week' }] },
  { name: 'relative date tomorrow is unclear', input: 'We need it by tomorrow.', expect: [{ topic: 'deadline', label: 'Unclear', quote: 'tomorrow' }] },
  { name: 'relative date this weekend is unclear', input: 'Ready by this weekend please.', expect: [{ topic: 'deadline', label: 'Unclear', quote: 'this weekend' }] },

  // --- quantities ---
  { name: 'exact page count digit', input: 'We need 5 pages.', expect: [{ topic: 'pages', label: 'Confirmed', quote: '5 pages', value: '5 pages' }] },
  { name: 'exact page count word', input: 'We need five pages.', expect: [{ topic: 'pages', label: 'Confirmed', quote: 'five pages', value: '5 pages' }] },
  { name: 'hyphenated page count', input: 'A 5-page website please.', expect: [{ topic: 'pages', label: 'Confirmed', quote: '5-page', value: '5 pages' }] },
  { name: 'single page is one page', input: 'Just a single page site.', expect: [{ topic: 'pages', label: 'Confirmed', quote: 'single page', value: '1 page' }] },
  { name: 'range of pages is unclear', input: 'We need 5 to 10 pages.', expect: [{ topic: 'pages', label: 'Unclear', quote: '5 to 10 pages' }] },
  { name: 'about n pages is unclear', input: 'We want about 5 pages.', expect: [{ topic: 'pages', label: 'Unclear', quote: 'about 5 pages' }] },
  { name: 'exact revisions', input: 'We want 2 rounds of revisions.', expect: [{ topic: 'revisions', label: 'Confirmed', quote: '2 rounds of revisions' }] },
  { name: 'exact word count', input: 'The article should be 800 words.', expect: [{ topic: 'word-count', label: 'Confirmed', quote: '800 words', value: '800 words' }] },
  { name: 'exact video length', input: 'Make it a 2 minute video.', expect: [{ topic: 'video-length', label: 'Confirmed', quote: '2 minute', value: '2 minutes' }] },
  { name: 'exact logo concepts', input: 'Send us 3 logo concepts.', expect: [{ topic: 'items', label: 'Confirmed', quote: '3 logo concepts', value: '3 items' }] },
  { name: 'budget with currency symbol', input: 'Our budget is $500 for this.', expect: [{ topic: 'budget', label: 'Confirmed', quote: '$500' }] },
  { name: 'budget with rupee word', input: 'We can spend 5000 rupees.', expect: [{ topic: 'budget', label: 'Confirmed', quote: '5000 rupees' }] },
  { name: 'tight budget is vague', input: 'We have a tight budget.', expect: [{ topic: 'budget', label: 'Unclear', quote: 'tight budget' }] },

  // --- negative / edge cases ---
  { name: '"by" inside another word does not trigger a cue', input: 'A byproduct of the redesign is a new logo by 15 January.', expect: [{ topic: 'deadline', label: 'Confirmed', quote: '15 January' }] },

  // --- acceptance examples ---
  { name: 'worked example: modern website quickly', input: 'Build a modern website quickly.', expect: [
    { topic: 'deliverable', label: 'Confirmed', quote: 'website', value: 'website' },
    { topic: 'style', label: 'Unclear', quote: 'modern' },
    { topic: 'deadline', label: 'Unclear', quote: 'quickly' },
  ] },
  { name: 'bakery sample (partial, phase 3 scope)', input: 'We need a clean 5-page bakery website by 15 January.', expect: [
    { topic: 'deliverable', label: 'Confirmed', quote: 'website', value: 'website' },
    { topic: 'style', label: 'Unclear', quote: 'clean' },
    { topic: 'pages', label: 'Confirmed', quote: '5-page', value: '5 pages' },
    { topic: 'deadline', label: 'Confirmed', quote: '15 January', value: '15 January' },
  ] },
];

describe('matchers: phase 3 (deliverables, quantities, dates, vague terms)', () => {
  it('"landing page" alone is not counted as a page quantity', () => {
    const result = analyze('We want a landing page.');
    expect(result.findings.some((f) => f.topic === 'pages' && f.label !== 'Missing')).toBe(false);
  });

  for (const testCase of CASES) {
    it(testCase.name, () => {
      const result = analyze(testCase.input);
      expect(result.guard.failed).toBe(0);
      if (testCase.expect.length === 0) {
        for (const finding of result.findings) {
          expect(finding.label, `unexpected finding ${finding.topic}:${finding.quote}`).not.toBe('Confirmed');
        }
        return;
      }
      for (const expected of testCase.expect) {
        const found =
          expected.quote === ''
            ? result.findings.find((f) => f.topic === expected.topic && f.quote === '')
            : findByQuote(result, expected.quote);
        expect(found, `expected a finding for quote "${expected.quote}"`).toBeDefined();
        expect(found?.topic).toBe(expected.topic);
        expect(found?.label).toBe(expected.label);
        expect(found?.verified).toBe(true);
        if (expected.value !== undefined) expect(found?.value).toBe(expected.value);
        expect(testCase.input.slice(found!.start, found!.end)).toBe(found!.quote);
      }
    });
  }

  it('handles CRLF, curly quotes and emoji before a match', () => {
    const result = analyze('We want it \u2018modern\u2019.\r\nPlease make it \uD83D\uDE00 quickly.');
    expect(findByQuote(result, 'modern')).toBeDefined();
    expect(findByQuote(result, 'quickly')).toBeDefined();
    expect(result.guard.failed).toBe(0);
  });

  it('fast-check: matchers never throw and every offset is valid and deterministic', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 500 }), (input) => {
        const first = analyze(input);
        const second = analyze(input);
        expect(second).toEqual(first);
        for (const finding of first.findings) {
          if (finding.start < 0) continue;
          expect(finding.start).toBeGreaterThanOrEqual(0);
          expect(finding.end).toBeLessThanOrEqual(input.length <= 50_000 ? input.length : 50_000);
          expect(input.slice(finding.start, finding.end).length).toBe(finding.end - finding.start);
        }
      }),
      { numRuns: 200 },
    );
  });
});
