// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { analyze } from '../analyze';
import { generateBrief, NONE_STATED_LITERAL, TBC_LITERAL } from './brief';
import { generateChecklist } from './checklist';
import { questionsToText, toMarkdown, toPlainText } from './markdown';
import { generateQuestions } from './questions';

describe('Phase 6: brief, checklist, questions and markdown builders', () => {
  it('golden test: "Build a modern website quickly."', () => {
    const result = analyze('Build a modern website quickly.');
    const byKey = (key: string) => result.brief.find((f) => f.key === key);

    expect(byKey('deliverable')).toMatchObject({ value: 'website', status: 'confirmed' });
    for (const key of ['pages', 'features', 'style', 'content-owner', 'deadline', 'platform-hosting']) {
      expect(byKey(key)).toMatchObject({ value: TBC_LITERAL, status: 'tbc', sourceFindingIds: [] });
    }
    expect(byKey('exclusions')).toMatchObject({ value: NONE_STATED_LITERAL, status: 'tbc', sourceFindingIds: [] });

    expect(result.checklist).toHaveLength(1);
    expect(result.checklist[0]?.text).toBe('Deliver: website');

    expect(result.questions.slice(0, 3).map((q) => q.topic)).toEqual(['pages', 'features', 'deadline']);
    expect(result.questions.slice(0, 3).every((q) => q.priority === 'Blocking')).toBe(true);
  });

  it('toMarkdown and toPlainText apply user edits and follow the exact layout', () => {
    const result = analyze('Build a modern website quickly.');
    const md = toMarkdown(result, { pages: 'Home, About, Contact' });
    expect(md).toContain('# Draft brief');
    expect(md).toContain('_Draft prepared with BriefReady. Review before sharing._');
    expect(md).toContain('## Brief');
    expect(md).toContain('- **Deliverable:** website');
    expect(md).toContain('- **Pages:** Home, About, Contact');
    expect(md).toContain('- **Visual style:** To be confirmed');
    expect(md).toContain('## Deliverables checklist');
    expect(md).toContain('- [ ] Deliver: website');
    expect(md).toContain('## Questions for the client');
    expect(md).toContain('1. [Blocking]');

    const txt = toPlainText(result, { pages: 'Home, About, Contact' });
    expect(txt).toContain('Draft brief');
    expect(txt).toContain('Pages: Home, About, Contact');

    const qText = questionsToText(result.questions);
    expect(qText.startsWith('A few quick questions before I start:\n1. ')).toBe(true);
  });

  it('ranks questions Blocking > Important > Nice to know, and Unclear beats Missing for same topic', () => {
    const result = analyze('Build a modern website with a few pages.');
    const priorities = result.questions.map((q) => q.priority);
    const firstImportant = priorities.indexOf('Important');
    const firstNice = priorities.indexOf('Nice to know');
    expect(firstImportant).toBeGreaterThan(0);
    expect(firstNice).toBeGreaterThan(firstImportant);

    const pagesQuestions = result.questions.filter((q) => q.topic === 'pages');
    expect(pagesQuestions).toHaveLength(1);
    expect(pagesQuestions[0]?.findingId).toContain('vague:');
  });

  it('unverified Confirmed findings are never included in brief or checklist', () => {
    const result = analyze('Build a website.');
    const unverified = result.findings.map((f) => ({ ...f, verified: false }));
    const brief = generateBrief('website', unverified);
    expect(brief.find((b) => b.key === 'deliverable')?.value).toBe(TBC_LITERAL);
    expect(generateChecklist(unverified)).toEqual([]);
  });

  it('deliberate-violation check: unsourced brief value fails traceability', () => {
    const result = analyze('Build a website.');
    const tampered = result.brief.map((b) => (b.key === 'pages' ? { ...b, value: 'Invented 10 pages' } : b));
    const violation = tampered.some(
      (b) => b.value !== TBC_LITERAL && b.value !== NONE_STATED_LITERAL && b.sourceFindingIds.length === 0,
    );
    expect(violation).toBe(true);
    expect(generateQuestions('website', result.findings).length).toBeGreaterThan(0);
  });
});
