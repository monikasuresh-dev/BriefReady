import { describe, expect, it } from 'vitest';
import { analyze } from '../index';
import { markdownInline, oneLine, toMarkdown, toPlainText } from './markdown';

const HOSTILE =
  'We need a website. Our budget is <img src=x onerror=alert(1)> 5000 rupees.\n## Injected heading\n- [ ] fake task\n' +
  'See [click me](javascript:alert(1)) and ![track](https://evil.example/pixel.png) please. Deadline is 1 March 2027.';

describe('exports treat the client text as plain text', () => {
  it('collapses line breaks so pasted text cannot start a heading or list', () => {
    expect(oneLine('a\n\n## b\n- c')).toBe('a ## b - c');
  });

  it('neutralises HTML, links and images', () => {
    const safe = markdownInline('<img src=x onerror=alert(1)> [a](javascript:alert(1)) ![b](https://x.example/p.png)');
    expect(safe).not.toContain('<');
    expect(safe).not.toContain('>');
    expect(safe).not.toMatch(/(^|[^\\])\[/);
    expect(safe).not.toMatch(/(^|[^\\])\]/);
  });

  it('keeps the exported document structure intact when the request is hostile', () => {
    const result = analyze(HOSTILE);
    const md = toMarkdown(result);
    const headings = md.split('\n').filter((line) => line.startsWith('#'));
    expect(headings).toEqual(['# Draft brief', '## Brief', '## Deliverables checklist', '## Questions for the client']);
    expect(md).not.toContain('<img');
    expect(md).not.toMatch(/(^|[^\\])!\[/);
    expect(md).not.toMatch(/(^|[^\\])\]\(/);
  });

  it('keeps the plain-text export to one line per brief field', () => {
    const text = toPlainText(analyze(HOSTILE));
    const briefLines = text.split('\n\n')[0]!.split('\n');
    expect(briefLines.slice(3).every((line) => /^[^\n]+: /.test(line))).toBe(true);
  });
});

describe('exports carry the question edits the person made', () => {
  const result = analyze('We need a website quickly. Budget flexible.');
  const first = result.questions[0]!;

  it('uses edited wording and appends custom questions', () => {
    const extras = { questionEdits: { [first.id]: 'My own wording of the first question?' }, extraQuestions: ['Do you have brand colours?'] };
    const md = toMarkdown(result, {}, extras);
    const plain = toPlainText(result, {}, extras);
    for (const out of [md, plain]) {
      expect(out).toContain('My own wording of the first question?');
      expect(out).not.toContain(first.text);
      expect(out).toContain('[Custom] Do you have brand colours?');
    }
  });

  it('is unchanged when nothing was edited', () => {
    expect(toMarkdown(result)).toContain(first.text);
    expect(toMarkdown(result, {}, {})).toBe(toMarkdown(result));
  });
});
