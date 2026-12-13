// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { makeFinding } from '../../tests/helpers/findings';
import { resolveOverlaps } from './resolve';

const f = (patch: Parameters<typeof makeFinding>[0]) => makeFinding({ topic: 'style', ...patch });

describe('resolveOverlaps', () => {
  it('keeps both findings when they do not overlap', () => {
    const out = resolveOverlaps([f({ id: 'a', start: 0, end: 5 }), f({ id: 'b', start: 6, end: 9 })]);
    expect(out.map((x) => x.id).sort()).toEqual(['a', 'b']);
  });
  it('lets Unclear beat Confirmed on the same span', () => {
    const out = resolveOverlaps([
      f({ id: 'c', label: 'Confirmed', start: 0, end: 5 }),
      f({ id: 'u', label: 'Unclear', start: 0, end: 5 }),
    ]);
    expect(out.map((x) => x.id)).toEqual(['u']);
  });
  it('lets the longer span beat the shorter one', () => {
    const out = resolveOverlaps([f({ id: 'short', start: 2, end: 5 }), f({ id: 'long', start: 0, end: 8 })]);
    expect(out.map((x) => x.id)).toEqual(['long']);
  });
  it('breaks a tie by ruleId order, whatever the input order', () => {
    const a = f({ id: 'a', ruleId: 'r1', start: 0, end: 5 });
    const b = f({ id: 'b', ruleId: 'r2', start: 0, end: 5 });
    expect(resolveOverlaps([a, b]).map((x) => x.id)).toEqual(['a']);
    expect(resolveOverlaps([b, a]).map((x) => x.id)).toEqual(['a']);
  });
  it('never makes findings about different topics compete', () => {
    const out = resolveOverlaps([f({ id: 'a', topic: 'style' }), f({ id: 'b', topic: 'deadline' })]);
    expect(out).toHaveLength(2);
  });
  it('does not compare findings from different sources', () => {
    const out = resolveOverlaps([f({ id: 'a' }), f({ id: 'b', source: 'later:1' })]);
    expect(out).toHaveLength(2);
  });
  it('passes Missing findings through untouched', () => {
    const missing = f({ id: 'm', label: 'Missing', quote: '', start: -1, end: -1 });
    expect(resolveOverlaps([missing, missing])).toHaveLength(2);
  });
});
