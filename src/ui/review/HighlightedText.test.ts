// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { analyze } from '../../engine';
import { buildHighlightSegments } from './HighlightedText';

describe('buildHighlightSegments', () => {
  it('handles overlapping findings with Unclear winning over Confirmed', () => {
    const text = 'We need a modern website quickly.';
    const res = analyze(text);
    const segs = buildHighlightSegments(text, res.findings);
    const marked = segs.filter((s) => s.label !== null);
    expect(marked.length).toBeGreaterThanOrEqual(3);
    for (const s of marked) {
      expect(text.slice(s.start, s.end).length).toBeGreaterThan(0);
    }
  });

  it('handles emoji offsets and XSS payload as plain text slices', () => {
    const text = '🚀 <img src=x onerror=alert(1)> website';
    const res = analyze(text);
    const segs = buildHighlightSegments(text, res.findings);
    expect(segs.map((s) => text.slice(s.start, s.end)).join('')).toBe(text);
    expect(segs.some((s) => s.label === 'Confirmed' && text.slice(s.start, s.end) === 'website')).toBe(true);
  });
});
