// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { analyze } from '../analyze';
import { mergeReply } from './merge';

describe('Phase 16: reply merge', () => {
  it('merges answered questions, leaves null untouched, and preserves history', () => {
    const base = analyze('Build a modern website quickly.');
    const questions = [
      { id: 'q1', topic: 'pages', t: 'multi' as const },
      { id: 'q2', topic: 'deadline', t: 'date' as const },
      { id: 'q3', topic: 'style', t: 'style' as const },
      { id: 'q4', topic: 'budget', t: 'text' as const },
    ];
    const merged = mergeReply(
      base,
      {
        id: 'K7Q2M9XD',
        h: 'hash1',
        a: { q1: ['Home', 'Services', 'Contact'], q2: '2027-01-15', q3: 'style', q4: null },
        st: { hero: 'carousel', layout: 'card-grid', nav: 'top-bar', palette: 'forest-linen', font: 'editorial-serif', motion: 'subtle' },
      },
      { original: base.input },
      questions,
    );

    expect(merged.updatedCount).toBe(3);
    expect(merged.result.guard.failed).toBe(0);
    expect(merged.result.brief.find((b) => b.key === 'pages')?.value).toBe('Home, Services, Contact');
    expect(merged.result.brief.find((b) => b.key === 'deadline')?.value).toBe('2027-01-15');
    expect(merged.result.brief.find((b) => b.key === 'style')?.status).toBe('confirmed');
    expect(merged.result.findings.find((f) => f.topic === 'budget')?.label).toBe('Missing');
    expect(merged.history.length).toBeGreaterThanOrEqual(3);
    expect(merged.result.questions.some((q) => q.topic === 'pages')).toBe(false);
  });
});
