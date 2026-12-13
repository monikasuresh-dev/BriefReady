// @vitest-environment node
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { isSpaceCode } from './normalize';
import { segment } from './segment';
import type { Segment } from './segment';

function texts(input: string): string[] {
  return segment(input).map((s) => input.slice(s.start, s.end));
}

// The contract: sorted, no overlap, no edge whitespace, every non-whitespace character covered.
function assertContract(input: string, segments: Segment[]): void {
  let previousEnd = 0;
  const covered = new Array<boolean>(input.length).fill(false);
  for (const s of segments) {
    expect(s.start).toBeGreaterThanOrEqual(previousEnd);
    expect(s.end).toBeGreaterThan(s.start);
    expect(isSpaceCode(input.charCodeAt(s.start))).toBe(false);
    expect(isSpaceCode(input.charCodeAt(s.end - 1))).toBe(false);
    for (let i = s.start; i < s.end; i++) covered[i] = true;
    previousEnd = s.end;
  }
  for (let i = 0; i < input.length; i++) {
    if (!isSpaceCode(input.charCodeAt(i))) expect(covered[i]).toBe(true);
  }
}

describe('segment', () => {
  const cases: [string, string, string[]][] = [
    ['two sentences', 'Build a site. Then add a blog.', ['Build a site.', 'Then add a blog.']],
    ['question and exclamation', 'Can you do it? Great!', ['Can you do it?', 'Great!']],
    ['e.g. and i.e.', 'Use e.g. a blog, i.e. news. Done.', ['Use e.g. a blog, i.e. news.', 'Done.']],
    ['vs.', 'Shop vs. blog is open. Next.', ['Shop vs. blog is open.', 'Next.']],
    ['a decimal number', 'It scored 3.5 stars. Fine.', ['It scored 3.5 stars.', 'Fine.']],
    ['a price with a decimal', 'Budget is 1,500.50 rupees', ['Budget is 1,500.50 rupees']],
    ['semicolons', 'logo; website; app', ['logo;', 'website;', 'app']],
    ['an ellipsis', 'Well... maybe. OK', ['Well...', 'maybe.', 'OK']],
    ['etc. before a new sentence', 'blog, shop, etc. Then more', ['blog, shop, etc.', 'Then more']],
    ['etc. inside a sentence', 'blog, shop, etc. and so on', ['blog, shop, etc. and so on']],
    ['a closing quote after a stop', 'He said "go." Then left.', ['He said "go."', 'Then left.']],
    ['no final stop', 'just one line', ['just one line']],
    ['empty input', '', []],
    ['only whitespace', ' \n\t ', []],
  ];
  it.each(cases)('handles %s', (_name, input, expected) => {
    expect(texts(input)).toEqual(expected);
    assertContract(input, segment(input));
  });

  it('keeps list markers with their item and marks them as bullets', () => {
    const input = '- one\n* two\n\u2022 three\n1. four\n2) five';
    expect(texts(input)).toEqual(['- one', '* two', '\u2022 three', '1. four', '2) five']);
    expect(segment(input).every((s) => s.kind === 'bullet')).toBe(true);
  });

  it('does not treat "1." at the start of a line as a sentence end', () => {
    expect(texts('1. Build a site. 2. Add a blog.')).toEqual(['1. Build a site.', '2. Add a blog.']);
  });

  it('handles CRLF and keeps offsets in the original string', () => {
    const input = 'Hello there.\r\nWe need a site.\r\n';
    expect(texts(input)).toEqual(['Hello there.', 'We need a site.']);
    assertContract(input, segment(input));
  });

  it('marks a semicolon piece as a phrase', () => {
    expect(segment('logo; website').map((s) => s.kind)).toEqual(['phrase', 'sentence']);
  });

  it('handles emoji and offsets after them', () => {
    const input = '\u{1F600} Need a logo. \u{1F680} Fast!';
    expect(texts(input)).toEqual(['\u{1F600} Need a logo.', '\u{1F680} Fast!']);
    assertContract(input, segment(input));
  });

  it('upholds the contract for random text built from awkward pieces', () => {
    const pieces = [
      'word',
      ' ',
      '. ',
      '.',
      ';',
      '; ',
      '\n',
      '\r\n',
      '- ',
      '1. ',
      'e.g. ',
      '3.5',
      '...',
      '?',
      '! ',
      '\u{1F600}',
      '"',
      '\u00A0',
    ];
    fc.assert(
      fc.property(fc.array(fc.constantFrom(...pieces), { maxLength: 60 }), (parts) => {
        const input = parts.join('');
        assertContract(input, segment(input));
      }),
      { numRuns: 1_000 },
    );
  });

  it('segments 50,000 characters in under 50 ms', () => {
    const input = 'We need a modern website for 3.5 months, e.g. a shop; a blog.\n- Add login\n'
      .repeat(700)
      .slice(0, 50_000);
    segment(input); // warm up the JIT
    const times: number[] = [];
    for (let run = 0; run < 5; run++) {
      const t0 = performance.now();
      segment(input);
      times.push(performance.now() - t0);
    }
    expect(input.length).toBe(50_000);
    expect(Math.min(...times)).toBeLessThan(50);
  });
});
